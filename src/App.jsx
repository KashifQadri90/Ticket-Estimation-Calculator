import { useState, useEffect } from 'react';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const [teams, setTeams] = useState(() => {
    const saved = localStorage.getItem('qbil_teams');
    return saved ? JSON.parse(saved) : [
      { id: 1, name: 'API Team', members: [{ id: 1, name: 'John Doe' }, { id: 2, name: 'Jane Smith' }], tasks: [] }
    ];
  });

  const [selectedTeamId, setSelectedTeamId] = useState(1);
  
  // Sprints Management
  const [sprints, setSprints] = useState(() => {
    const saved = localStorage.getItem('qbil_sprints');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [activeSprint, setActiveSprint] = useState(() => {
    const saved = localStorage.getItem('qbil_active_sprint');
    return saved ? JSON.parse(saved) : null;
  });

  const [jiraConfig, setJiraConfig] = useState(() => {
    const saved = localStorage.getItem('qbil_jira_config');
    return saved ? JSON.parse(saved) : { domain: '', email: '', apiToken: '', project: '' };
  });

  const [jiraIssues, setJiraIssues] = useState([]);
  const [isLoadingJira, setIsLoadingJira] = useState(false);
  const [jiraError, setJiraError] = useState('');

  const [sprintHistory, setSprintHistory] = useState(() => {
    const saved = localStorage.getItem('qbil_sprint_history');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => { localStorage.setItem('qbil_teams', JSON.stringify(teams)); }, [teams]);
  useEffect(() => { localStorage.setItem('qbil_sprints', JSON.stringify(sprints)); }, [sprints]);
  useEffect(() => { localStorage.setItem('qbil_active_sprint', JSON.stringify(activeSprint)); }, [activeSprint]);
  useEffect(() => { localStorage.setItem('qbil_jira_config', JSON.stringify(jiraConfig)); }, [jiraConfig]);
  useEffect(() => { localStorage.setItem('qbil_sprint_history', JSON.stringify(sprintHistory)); }, [sprintHistory]);

  const selectedTeam = teams.find(t => t.id === selectedTeamId) || teams[0];

  // Team Management Functions
  const addTeam = () => {
    const newId = Math.max(...teams.map(t => t.id), 0) + 1;
    setTeams([...teams, { id: newId, name: `Team ${newId}`, members: [{ id: 1, name: 'Member 1' }], tasks: [] }]);
    setSelectedTeamId(newId);
  };

  const updateTeam = (teamId, updates) => {
    setTeams(teams.map(team => team.id === teamId ? { ...team, ...updates } : team));
  };

  const deleteTeam = (teamId) => {
    if (teams.length > 1) {
      setTeams(teams.filter(t => t.id !== teamId));
      if (selectedTeamId === teamId) setSelectedTeamId(teams[0].id);
    }
  };

  const addMember = (teamId) => {
    const team = teams.find(t => t.id === teamId);
    const newId = team.members.length > 0 ? Math.max(...team.members.map(m => m.id)) + 1 : 1;
    updateTeam(teamId, { members: [...team.members, { id: newId, name: `Member ${newId}` }] });
  };

  const updateMember = (teamId, memberId, name) => {
    const team = teams.find(t => t.id === teamId);
    updateTeam(teamId, { members: team.members.map(m => m.id === memberId ? { ...m, name } : m) });
  };

  const deleteMember = (teamId, memberId) => {
    const team = teams.find(t => t.id === teamId);
    if (team.members.length > 1) {
      updateTeam(teamId, { members: team.members.filter(m => m.id !== memberId) });
      updateTeam(teamId, { tasks: team.tasks.map(t => ({ ...t, assignedTo: t.assignedTo === memberId ? null : t.assignedTo })) });
    }
  };

  // Task Management Functions
  const addTask = (teamId, taskData = {}) => {
    const team = teams.find(t => t.id === teamId);
    const newId = team.tasks.length > 0 ? Math.max(...team.tasks.map(t => t.id)) + 1 : 1;
    const newTask = { 
      id: newId, 
      name: taskData.name || `Task ${newId}`, 
      devHours: 0, 
      qaHours: 0, 
      reviewHours: 0, 
      status: 'not-started', 
      jiraKey: '', 
      assignedTo: null,
      sprintId: activeSprint?.id || null,
      ...taskData 
    };
    updateTeam(teamId, { tasks: [...team.tasks, newTask] });
  };

  const updateTask = (teamId, taskId, updates) => {
    const team = teams.find(t => t.id === teamId);
    updateTeam(teamId, { tasks: team.tasks.map(t => t.id === taskId ? { ...t, ...updates } : t) });
  };

  const deleteTask = (teamId, taskId) => {
    const team = teams.find(t => t.id === teamId);
    updateTeam(teamId, { tasks: team.tasks.filter(t => t.id !== taskId) });
  };

  // Sprint Management Functions
  const createSprint = (sprintName, startDate, endDate) => {
    const newId = Math.max(...sprints.map(s => s.id), 0) + 1;
    const newSprint = {
      id: newId,
      name: sprintName,
      startDate,
      endDate,
      status: 'active',
      createdAt: new Date().toISOString()
    };
    setSprints([...sprints, newSprint]);
    setActiveSprint(newSprint);
    return newSprint;
  };

  const completeSprint = (sprintId) => {
    const sprint = sprints.find(s => s.id === sprintId);
    if (!sprint) return;

    const sprintData = {
      ...sprint,
      completedAt: new Date().toISOString(),
      status: 'completed',
      teams: teams.map(team => ({
        ...team,
        tasks: team.tasks.filter(t => t.sprintId === sprintId),
        stats: getTeamStats(team, sprintId)
      }))
    };

    setSprints(sprints.map(s => s.id === sprintId ? { ...s, status: 'completed' } : s));
    setSprintHistory([sprintData, ...sprintHistory]);
    
    if (activeSprint?.id === sprintId) {
      setActiveSprint(null);
    }

    alert('✓ Sprint completed and saved to history!');
  };

  const deleteSprint = (sprintId) => {
    if (confirm('⚠️ Delete this sprint? Tasks assigned to it will remain but lose sprint association.')) {
      setSprints(sprints.filter(s => s.id !== sprintId));
      if (activeSprint?.id === sprintId) {
        setActiveSprint(null);
      }
      teams.forEach(team => {
        updateTeam(team.id, {
          tasks: team.tasks.map(t => t.sprintId === sprintId ? { ...t, sprintId: null } : t)
        });
      });
    }
  };

  // JIRA Integration
  const fetchJiraIssues = async () => {
    if (!jiraConfig.domain || !jiraConfig.email || !jiraConfig.apiToken || !jiraConfig.project) {
      setJiraError('Please fill in all JIRA configuration fields');
      return;
    }
    setIsLoadingJira(true);
    setJiraError('');
    try {
      const auth = btoa(`${jiraConfig.email}:${jiraConfig.apiToken}`);
      const response = await fetch(`https://${jiraConfig.domain}/rest/api/3/search?jql=project=${jiraConfig.project}`, {
        headers: { 'Authorization': `Basic ${auth}`, 'Accept': 'application/json' }
      });
      if (!response.ok) throw new Error(`JIRA API Error: ${response.status}`);
      const data = await response.json();
      setJiraIssues(data.issues || []);
    } catch (error) {
      setJiraError(error.message);
    } finally {
      setIsLoadingJira(false);
    }
  };

  const importJiraIssue = (issue) => {
    addTask(selectedTeamId, { 
      name: `${issue.key}: ${issue.fields.summary}`, 
      jiraKey: issue.key,
      sprintId: activeSprint?.id || null
    });
  };

  // Calculation Functions
  const calculateStoryPoints = (totalHours) => {
    if (totalHours <= 0) return 0;
    if (totalHours <= 8) return 1;
    if (totalHours <= 16) return 2;
    if (totalHours <= 32) return 3;
    if (totalHours <= 40) return 5;
    return Math.ceil(totalHours / 8);
  };

  const getTeamStats = (team, sprintId = null) => {
    const relevantTasks = sprintId 
      ? team.tasks.filter(t => t.sprintId === sprintId)
      : team.tasks.filter(t => !activeSprint || t.sprintId === activeSprint.id);
    
    const totalStoryPoints = relevantTasks.reduce((sum, task) => {
      return sum + calculateStoryPoints(task.devHours + task.qaHours + task.reviewHours);
    }, 0);
    const capacity = team.members.length * 9;
    return {
      totalStoryPoints, capacity, remaining: capacity - totalStoryPoints,
      utilization: capacity > 0 ? Math.round((totalStoryPoints / capacity) * 100) : 0,
      completedTasks: relevantTasks.filter(t => t.status === 'completed').length,
      inProgressTasks: relevantTasks.filter(t => t.status === 'in-progress').length,
      notStartedTasks: relevantTasks.filter(t => t.status === 'not-started').length
    };
  };

  const getMemberWorkload = (team, memberId, sprintId = null) => {
    const relevantTasks = sprintId
      ? team.tasks.filter(t => t.assignedTo === memberId && t.sprintId === sprintId)
      : team.tasks.filter(t => t.assignedTo === memberId && (!activeSprint || t.sprintId === activeSprint.id));
    
    return relevantTasks.reduce((sum, task) => {
      return sum + calculateStoryPoints(task.devHours + task.qaHours + task.reviewHours);
    }, 0);
  };

  // Export Functions
  const exportSprintToCSV = (sprint) => {
    let csv = 'Team,Task,JIRA Key,Assigned To,Status,Dev Hours,QA Hours,Review Hours,Total Hours,Story Points\n';
    sprint.teams.forEach(team => {
      team.tasks.forEach(task => {
        const totalHours = task.devHours + task.qaHours + task.reviewHours;
        const assignedMember = team.members.find(m => m.id === task.assignedTo);
        const assignedName = assignedMember ? assignedMember.name : 'Unassigned';
        csv += `"${team.name}","${task.name}","${task.jiraKey || ''}","${assignedName}","${task.status}",${task.devHours},${task.qaHours},${task.reviewHours},${totalHours},${calculateStoryPoints(totalHours)}\n`;
      });
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sprint-${sprint.name.replace(/\s+/g, '-')}-report.csv`;
    a.click();
  };

  const exportCurrentSprintToCSV = () => {
    if (!activeSprint) {
      alert('⚠️ No active sprint to export');
      return;
    }
    const currentSprint = {
      name: activeSprint.name,
      date: new Date().toISOString(),
      teams: teams.map(team => ({
        ...team,
        tasks: team.tasks.filter(t => t.sprintId === activeSprint.id)
      }))
    };
    exportSprintToCSV(currentSprint);
  };

  // Data Management
  const clearAllData = () => {
    if (confirm('⚠️ This will delete ALL data including teams, tasks, sprints, and history. Are you sure?')) {
      localStorage.clear();
      setTeams([{ id: 1, name: 'Team 1', members: [{ id: 1, name: 'Member 1' }], tasks: [] }]);
      setSelectedTeamId(1);
      setJiraConfig({ domain: '', email: '', apiToken: '', project: '' });
      setSprints([]);
      setActiveSprint(null);
      setSprintHistory([]);
      alert('✓ All data cleared successfully!');
    }
  };

  const exportAllData = () => {
    const allData = {
      teams, jiraConfig, sprints, activeSprint, sprintHistory,
      exportDate: new Date().toISOString(),
      version: '2.0'
    };
    const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qbil-backup-${new Date().toLocaleDateString().replace(/\//g, '-')}.json`;
    a.click();
  };

  const importAllData = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.teams && Array.isArray(data.teams)) {
          setTeams(data.teams);
          setSelectedTeamId(data.teams[0]?.id || 1);
        }
        if (data.jiraConfig) setJiraConfig(data.jiraConfig);
        if (data.sprints) setSprints(data.sprints);
        if (data.activeSprint) setActiveSprint(data.activeSprint);
        if (data.sprintHistory) setSprintHistory(data.sprintHistory);
        alert('✓ Data imported successfully!');
      } catch (error) {
        alert('❌ Error importing data. Please check the file format.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">Qbil Estimation & Sprint Tracker</h1>
              <p className="text-sm text-gray-600">
                {activeSprint ? `📍 Active Sprint: ${activeSprint.name}` : 'No active sprint'}
              </p>
            </div>
            <div className="flex gap-2">
              <button onClick={exportAllData} className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium">
                💾 Export Backup
              </button>
              <label className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium cursor-pointer">
                📥 Import Backup
                <input type="file" accept=".json" onChange={importAllData} className="hidden" />
              </label>
              <button onClick={clearAllData} className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium">
                🗑️ Clear All
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 flex space-x-8">
          {['dashboard', 'sprints', 'teams', 'estimation', 'jira', 'reports'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${activeTab === tab ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {tab === 'dashboard' && '📊 Dashboard'}
              {tab === 'sprints' && '🏃 Sprints'}
              {tab === 'teams' && '👥 Teams'}
              {tab === 'estimation' && '🧮 Estimation'}
              {tab === 'jira' && '🔗 JIRA'}
              {tab === 'reports' && '📈 Reports'}
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* DASHBOARD TAB */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Overview Dashboard</h2>

            <div className="grid grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm text-gray-600 mb-1">Total Teams</div>
                <div className="text-3xl font-bold text-blue-600">{teams.length}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm text-gray-600 mb-1">Total Members</div>
                <div className="text-3xl font-bold text-green-600">{teams.reduce((sum, t) => sum + t.members.length, 0)}</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm text-gray-600 mb-1">Active Sprint Tasks</div>
                <div className="text-3xl font-bold text-purple-600">
                  {activeSprint ? teams.reduce((sum, t) => sum + t.tasks.filter(task => task.sprintId === activeSprint.id).length, 0) : 0}
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-sm text-gray-600 mb-1">Completed Sprints</div>
                <div className="text-3xl font-bold text-orange-600">{sprintHistory.length}</div>
              </div>
            </div>

            {activeSprint && (
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-xl font-bold mb-4">Active Sprint: {activeSprint.name}</h3>
                <div className="space-y-4">
                  {teams.map(team => {
                    const stats = getTeamStats(team, activeSprint.id);
                    return (
                      <div key={team.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-bold text-lg">{team.name}</h4>
                          <button onClick={() => { setSelectedTeamId(team.id); setActiveTab('estimation'); }}
                            className="px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-sm">View →</button>
                        </div>
                        <div className="grid grid-cols-5 gap-3 text-sm">
                          <div><span className="text-gray-600">Members:</span> <span className="font-semibold">{team.members.length}</span></div>
                          <div><span className="text-gray-600">Capacity:</span> <span className="font-semibold text-blue-600">{stats.capacity} pts</span></div>
                          <div><span className="text-gray-600">Planned:</span> <span className="font-semibold">{stats.totalStoryPoints} pts</span></div>
                          <div><span className="text-gray-600">Utilization:</span> <span className={`font-semibold ${stats.utilization > 100 ? 'text-red-600' : stats.utilization > 80 ? 'text-orange-600' : 'text-green-600'}`}>{stats.utilization}%</span></div>
                          <div><span className="text-gray-600">Completed:</span> <span className="font-semibold text-green-600">{stats.completedTasks}/{stats.completedTasks + stats.inProgressTasks + stats.notStartedTasks}</span></div>
                        </div>
                        <div className="mt-3">
                          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div className={`h-full ${stats.utilization > 100 ? 'bg-red-500' : stats.utilization > 80 ? 'bg-orange-500' : 'bg-green-500'}`}
                              style={{ width: `${Math.min(stats.utilization, 100)}%` }} />
                          </div>
                        </div>
                        {team.members.length > 0 && (
                          <div className="mt-3 pt-3 border-t">
                            <div className="text-xs text-gray-600 mb-2 font-semibold">Member Workload:</div>
                            <div className="grid grid-cols-2 gap-2">
                              {team.members.map(member => {
                                const workload = getMemberWorkload(team, member.id, activeSprint.id);
                                const memberCapacity = 9;
                                const memberUtil = Math.round((workload / memberCapacity) * 100);
                                return (
                                  <div key={member.id} className="flex items-center justify-between text-xs bg-gray-50 p-2 rounded">
                                    <span className="truncate mr-2">👤 {member.name}</span>
                                    <span className={`font-semibold ${memberUtil > 100 ? 'text-red-600' : memberUtil > 80 ? 'text-orange-600' : 'text-green-600'}`}>
                                      {workload}/{memberCapacity} pts
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {!activeSprint && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
                <p className="text-yellow-800 font-semibold">⚠️ No active sprint</p>
                <p className="text-sm text-yellow-700 mt-2">Create and activate a sprint in the Sprints tab to start planning</p>
              </div>
            )}
          </div>
        )}

        {/* SPRINTS TAB */}
        {activeTab === 'sprints' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Sprint Management</h2>
              <button
                onClick={() => {
                  const name = prompt('Enter sprint name:', `Sprint ${sprints.length + 1}`);
                  if (!name) return;
                  const startDate = prompt('Enter start date (YYYY-MM-DD):', new Date().toISOString().split('T')[0]);
                  if (!startDate) return;
                  const endDate = prompt('Enter end date (YYYY-MM-DD):', new Date(Date.now() + 14*24*60*60*1000).toISOString().split('T')[0]);
                  if (!endDate) return;
                  createSprint(name, startDate, endDate);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                + Create New Sprint
              </button>
            </div>

            {activeSprint && (
              <div className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-300 rounded-lg p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-3 py-1 bg-green-600 text-white text-xs font-bold rounded-full">ACTIVE</span>
                      <h3 className="text-2xl font-bold text-gray-800">{activeSprint.name}</h3>
                    </div>
                    <p className="text-sm text-gray-600">
                      📅 {new Date(activeSprint.startDate).toLocaleDateString()} - {new Date(activeSprint.endDate).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    onClick={() => completeSprint(activeSprint.id)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                  >
                    ✓ Complete Sprint
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-4 mt-4">
                  {teams.map(team => {
                    const stats = getTeamStats(team, activeSprint.id);
                    return (
                      <div key={team.id} className="bg-white rounded-lg p-4">
                        <div className="text-sm font-semibold text-gray-700 mb-2">{team.name}</div>
                        <div className="text-2xl font-bold text-blue-600">{stats.totalStoryPoints}/{stats.capacity}</div>
                        <div className="text-xs text-gray-600">{stats.utilization}% utilized</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-bold mb-4">All Sprints ({sprints.length})</h3>
              
              {sprints.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <p className="text-lg mb-2">No sprints created yet</p>
                  <p className="text-sm">Click "Create New Sprint" to get started</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sprints.map(sprint => {
                    const isActive = activeSprint?.id === sprint.id;
                    const totalTasks = teams.reduce((sum, team) => 
                      sum + team.tasks.filter(t => t.sprintId === sprint.id).length, 0);
                    
                    return (
                      <div key={sprint.id} className={`border rounded-lg p-4 ${isActive ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}>
                        <div className="flex justify-between items-center">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              {isActive && <span className="px-2 py-1 bg-green-600 text-white text-xs font-bold rounded">ACTIVE</span>}
                              {sprint.status === 'completed' && <span className="px-2 py-1 bg-gray-600 text-white text-xs font-bold rounded">COMPLETED</span>}
                              <h4 className="text-lg font-bold text-gray-800">{sprint.name}</h4>
                            </div>
                            <p className="text-sm text-gray-600">
                              📅 {new Date(sprint.startDate).toLocaleDateString()} - {new Date(sprint.endDate).toLocaleDateString()}
                              <span className="ml-4">📋 {totalTasks} tasks</span>
                            </p>
                          </div>
                          <div className="flex gap-2">
                            {!isActive && sprint.status !== 'completed' && (
                              <button
                                onClick={() => setActiveSprint(sprint)}
                                className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                              >
                                Set Active
                              </button>
                            )}
                            {sprint.status === 'completed' && (
                              <button
                                onClick={() => {
                                  const historyEntry = sprintHistory.find(h => h.id === sprint.id);
                                  if (historyEntry) {
                                    exportSprintToCSV(historyEntry);
                                  }
                                }}
                                className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
                              >
                                📥 Export
                              </button>
                            )}
                            {!isActive && (
                              <button
                                onClick={() => deleteSprint(sprint.id)}
                                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
                              >
                                🗑️
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TEAMS TAB */}
        {activeTab === 'teams' && (
          <div className="space-y-6">
            <div className="flex justify-between">
              <h2 className="text-2xl font-bold">Team & Member Management</h2>
              <button onClick={addTeam} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">+ Add Team</button>
            </div>
            <div className="grid lg:grid-cols-2 gap-6">
              {teams.map(team => {
                const stats = activeSprint ? getTeamStats(team, activeSprint.id) : getTeamStats(team);
                return (
                  <div key={team.id} className="bg-white rounded-lg shadow-md p-6">
                    <div className="flex justify-between items-start mb-4">
                      <input type="text" value={team.name} onChange={(e) => updateTeam(team.id, { name: e.target.value })}
                        className="text-xl font-bold bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none" />
                      {teams.length > 1 && <button onClick={() => deleteTeam(team.id)} className="text-red-500 hover:text-red-700">🗑️</button>}
                    </div>
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="text-sm font-semibold text-gray-700">Team Members ({team.members.length})</h3>
                        <button onClick={() => addMember(team.id)} className="text-xs px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700">+ Add Member</button>
                      </div>
                      <div className="space-y-2">
                        {team.members.map(member => {
                          const workload = activeSprint ? getMemberWorkload(team, member.id, activeSprint.id) : getMemberWorkload(team, member.id);
                          return (
                            <div key={member.id} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                              <span className="text-blue-600">👤</span>
                              <input type="text" value={member.name} onChange={(e) => updateMember(team.id, member.id, e.target.value)}
                                className="flex-1 px-2 py-1 text-sm bg-transparent border-b border-transparent hover:border-gray-300 focus:border-blue-500 focus:outline-none" />
                              <span className="text-xs text-gray-600 font-semibold">{workload}/9 pts</span>
                              {team.members.length > 1 && (
                                <button onClick={() => deleteMember(team.id, member.id)} className="text-red-500 hover:text-red-700 text-sm">✕</button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="pt-3 border-t border-gray-200">
                      <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                        <div><span className="text-gray-600">Capacity:</span> <span className="ml-2 font-semibold text-blue-600">{stats.capacity} pts</span></div>
                        <div><span className="text-gray-600">Used:</span> <span className="ml-2 font-semibold">{stats.totalStoryPoints} pts</span></div>
                        <div><span className="text-gray-600">Sprint Tasks:</span> <span className="ml-2 font-semibold">{stats.completedTasks + stats.inProgressTasks + stats.notStartedTasks}</span></div>
                        <div><span className="text-gray-600">Completed:</span> <span className="ml-2 font-semibold text-green-600">{stats.completedTasks}</span></div>
                      </div>
                      <button onClick={() => { setSelectedTeamId(team.id); setActiveTab('estimation'); }}
                        className="w-full px-3 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors text-sm font-medium">
                        Manage Tasks →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ESTIMATION TAB */}
        {activeTab === 'estimation' && selectedTeam && (() => {
          const stats = activeSprint ? getTeamStats(selectedTeam, activeSprint.id) : getTeamStats(selectedTeam);
          const sprintTasks = activeSprint 
            ? selectedTeam.tasks.filter(t => t.sprintId === activeSprint.id)
            : selectedTeam.tasks.filter(t => !t.sprintId);
          
          return (
            <div className="space-y-6">
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Task Estimation</h2>
                  <select value={selectedTeamId} onChange={(e) => setSelectedTeamId(parseInt(e.target.value))}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                
                {activeSprint && (
                  <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      <span className="font-semibold">Active Sprint:</span> {activeSprint.name} 
                      <span className="ml-3">📅 {new Date(activeSprint.startDate).toLocaleDateString()} - {new Date(activeSprint.endDate).toLocaleDateString()}</span>
                    </p>
                  </div>
                )}
                
                <div className="grid grid-cols-4 gap-4 mb-6 p-4 bg-blue-50 rounded-lg">
                  <div><div className="text-sm text-gray-600">Capacity</div><div className="text-2xl font-bold text-blue-600">{stats.capacity}</div><div className="text-xs text-gray-500">{selectedTeam.members.length} members</div></div>
                  <div><div className="text-sm text-gray-600">Planned</div><div className="text-2xl font-bold text-gray-800">{stats.totalStoryPoints}</div></div>
                  <div><div className="text-sm text-gray-600">Remaining</div><div className={`text-2xl font-bold ${stats.remaining >= 0 ? 'text-green-600' : 'text-red-600'}`}>{stats.remaining}</div></div>
                  <div><div className="text-sm text-gray-600">Utilization</div><div className="text-2xl font-bold text-purple-600">{stats.utilization}%</div></div>
                </div>
                
                <div className="flex gap-3 mb-6">
                  <button onClick={() => addTask(selectedTeam.id)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">+ Add Task</button>
                  <button onClick={exportCurrentSprintToCSV} disabled={!activeSprint} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed">📥 Export to CSV</button>
                  <button onClick={() => activeSprint && completeSprint(activeSprint.id)} disabled={!activeSprint} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium disabled:bg-gray-400 disabled:cursor-not-allowed">✓ Complete Sprint</button>
                </div>
                
                <div className="space-y-4">
                  {sprintTasks.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <p className="text-lg mb-2">No tasks in {activeSprint ? 'this sprint' : 'any sprint'}</p>
                      <p className="text-sm">Click "Add Task" or import from JIRA</p>
                    </div>
                  ) : (
                    sprintTasks.map(task => {
                      const totalHours = task.devHours + task.qaHours + task.reviewHours;
                      const storyPoints = calculateStoryPoints(totalHours);
                      const assignedMember = selectedTeam.members.find(m => m.id === task.assignedTo);
                      return (
                        <div key={task.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1 mr-4">
                              <input type="text" value={task.name} onChange={(e) => updateTask(selectedTeam.id, task.id, { name: e.target.value })}
                                className="text-lg font-semibold text-gray-800 bg-transparent border-b border-gray-300 focus:border-blue-500 focus:outline-none w-full mb-2" placeholder="Task name" />
                              <div className="flex items-center gap-3 text-sm">
                                {task.jiraKey && <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">🔗 {task.jiraKey}</span>}
                                <div className="flex items-center gap-2">
                                  <label className="text-xs text-gray-600">Assign to:</label>
                                  <select value={task.assignedTo || ''} onChange={(e) => updateTask(selectedTeam.id, task.id, { assignedTo: e.target.value ? parseInt(e.target.value) : null })}
                                    className="text-xs px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    <option value="">Unassigned</option>
                                    {selectedTeam.members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                  </select>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <select value={task.status} onChange={(e) => updateTask(selectedTeam.id, task.id, { status: e.target.value })}
                                className="px-3 py-1 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="not-started">Not Started</option>
                                <option value="in-progress">In Progress</option>
                                <option value="completed">Completed</option>
                              </select>
                              <button onClick={() => deleteTask(selectedTeam.id, task.id)} className="text-red-500 hover:text-red-700">🗑️</button>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-3 mb-3">
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">Dev Hours</label>
                              <input type="number" min="0" step="0.5" value={task.devHours || ''} onChange={(e) => updateTask(selectedTeam.id, task.id, { devHours: parseFloat(e.target.value) || 0 })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="0" />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">QA Hours</label>
                              <input type="number" min="0" step="0.5" value={task.qaHours || ''} onChange={(e) => updateTask(selectedTeam.id, task.id, { qaHours: parseFloat(e.target.value) || 0 })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="0" />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-600 mb-1">Review Hours</label>
                              <input type="number" min="0" step="0.5" value={task.reviewHours || ''} onChange={(e) => updateTask(selectedTeam.id, task.id, { reviewHours: parseFloat(e.target.value) || 0 })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="0" />
                            </div>
                          </div>
                          <div className="flex justify-between items-center pt-3 border-t border-gray-300">
                            <div className="flex items-center gap-3">
                              <span className="text-sm text-gray-600">Total: <span className="font-semibold">{totalHours} hours</span></span>
                              {assignedMember && <span className="text-xs px-2 py-1 bg-blue-50 text-blue-700 rounded-full">👤 {assignedMember.name}</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              {task.status === 'completed' && <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">✓ Done</span>}
                              {task.status === 'in-progress' && <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full">⏳ In Progress</span>}
                              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-bold">{storyPoints} {storyPoints === 1 ? 'point' : 'points'}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Story Points Reference</h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {[{p:1,h:'1-8'},{p:2,h:'9-16'},{p:3,h:'17-32'},{p:5,h:'33-40'},{p:'8+',h:'40+'}].map((r,i) => (
                    <div key={i} className="p-3 bg-blue-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-blue-600">{r.p}</div>
                      <div className="text-sm text-gray-600">{r.h} hours</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* JIRA TAB */}
        {activeTab === 'jira' && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">JIRA Integration</h2>
            <p className="text-sm text-gray-600 mb-6">Connect to JIRA to import issues directly</p>
            
            {activeSprint && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800">
                  <span className="font-semibold">✓ Active Sprint:</span> {activeSprint.name} - Imported tasks will be assigned to this sprint
                </p>
              </div>
            )}
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">JIRA Domain</label>
                <input type="text" value={jiraConfig.domain} onChange={(e) => setJiraConfig({...jiraConfig, domain: e.target.value})}
                  placeholder="yourcompany.atlassian.net" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input type="email" value={jiraConfig.email} onChange={(e) => setJiraConfig({...jiraConfig, email: e.target.value})}
                  placeholder="your.email@company.com" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">API Token</label>
                <input type="password" value={jiraConfig.apiToken} onChange={(e) => setJiraConfig({...jiraConfig, apiToken: e.target.value})}
                  placeholder="Your JIRA API token" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <p className="text-xs text-gray-500 mt-1">
                  Generate at: <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Atlassian API Tokens</a>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Project Key</label>
                <input type="text" value={jiraConfig.project} onChange={(e) => setJiraConfig({...jiraConfig, project: e.target.value})}
                  placeholder="PROJ" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <button onClick={fetchJiraIssues} disabled={isLoadingJira}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:bg-gray-400">
                {isLoadingJira ? 'Loading...' : '🔍 Fetch Issues'}
              </button>
              {jiraError && <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">⚠️ {jiraError}</div>}
            </div>
            {jiraIssues.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Available Issues ({jiraIssues.length})</h3>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {jiraIssues.map(issue => (
                    <div key={issue.id} className="flex justify-between items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <div className="flex-1">
                        <div className="font-semibold text-gray-800">{issue.key}</div>
                        <div className="text-sm text-gray-600">{issue.fields.summary}</div>
                        <div className="text-xs text-gray-500 mt-1">Type: {issue.fields.issuetype.name} | Status: {issue.fields.status.name}</div>
                      </div>
                      <button onClick={() => importJiraIssue(issue)} className="ml-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium">Import</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* REPORTS TAB */}
        {activeTab === 'reports' && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Sprint Reports</h2>
            <p className="text-sm text-gray-600 mb-6">View completed sprint history and track team member performance</p>
            {sprintHistory.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p className="text-lg mb-2">No sprint history yet</p>
                <p className="text-sm">Complete a sprint in the Estimation tab to see reports here</p>
              </div>
            ) : (
              <div className="space-y-6">
                {sprintHistory.map(sprint => (
                  <div key={sprint.id} className="border border-gray-200 rounded-lg p-6 bg-gray-50">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">{sprint.name}</h3>
                        <p className="text-sm text-gray-600">
                          Completed: {new Date(sprint.completedAt).toLocaleDateString()} at {new Date(sprint.completedAt).toLocaleTimeString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          Sprint Period: {new Date(sprint.startDate).toLocaleDateString()} - {new Date(sprint.endDate).toLocaleDateString()}
                        </p>
                      </div>
                      <button onClick={() => exportSprintToCSV(sprint)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">📥 Export CSV</button>
                    </div>
                    {sprint.teams.map(team => (
                      <div key={team.id} className="mb-4 p-4 bg-white rounded-lg">
                        <h4 className="font-bold text-gray-800 mb-3">{team.name}</h4>
                        <div className="grid grid-cols-4 gap-4 mb-4">
                          <div className="text-center"><div className="text-sm text-gray-600">Capacity</div><div className="text-xl font-bold text-blue-600">{team.stats.capacity}</div></div>
                          <div className="text-center"><div className="text-sm text-gray-600">Total Points</div><div className="text-xl font-bold text-gray-800">{team.stats.totalStoryPoints}</div></div>
                          <div className="text-center"><div className="text-sm text-gray-600">Completed</div><div className="text-xl font-bold text-green-600">{team.stats.completedTasks}</div></div>
                          <div className="text-center"><div className="text-sm text-gray-600">Incomplete</div><div className="text-xl font-bold text-orange-600">{team.stats.inProgressTasks + team.stats.notStartedTasks}</div></div>
                        </div>
                        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                          <h5 className="font-semibold text-gray-700 mb-2 text-sm"> 📊 Team Member Performance</h5>
                          <div className="space-y-1">
                            {team.members.map(member => {
                              const memberTasks = team.tasks.filter(t => t.assignedTo === member.id);
                              const completedCount = memberTasks.filter(t => t.status === 'completed').length;
                              const incompleteCount = memberTasks.filter(t => t.status !== 'completed').length;
                              return (
                                <div key={member.id} className="flex justify-between items-center text-sm py-1">
                                  <span className="font-medium text-gray-700">👤 {member.name}</span>
                                  <div className="flex gap-4">
                                    <span className="text-green-600 font-semibold">✓ {completedCount} completed</span>
                                    {incompleteCount > 0 && <span className="text-red-600 font-semibold">✗ {incompleteCount} incomplete</span>}
                                    {memberTasks.length === 0 && <span className="text-gray-400">No tasks assigned</span>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <h5 className="font-semibold text-gray-700 text-sm mb-2">Task Details</h5>
                          {team.tasks.map(task => {
                            const totalHours = task.devHours + task.qaHours + task.reviewHours;
                            const points = calculateStoryPoints(totalHours);
                            const assignedMember = team.members.find(m => m.id === task.assignedTo);
                            return (
                              <div key={task.id} className="flex justify-between items-center p-2 bg-gray-50 rounded text-sm">
                                <div className="flex-1">
                                  <span className="font-medium">{task.name}</span>
                                  {assignedMember && <span className="ml-2 text-xs text-gray-600">(👤 {assignedMember.name})</span>}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className={`px-2 py-1 rounded text-xs ${
                                    task.status === 'completed' ? 'bg-green-100 text-green-700' :
                                    task.status === 'in-progress' ? 'bg-yellow-100 text-yellow-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {task.status}
                                  </span>
                                  <span className="font-semibold">{points} pts</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
