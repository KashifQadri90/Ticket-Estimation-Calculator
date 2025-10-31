# Qbil Estimation & Sprint Tracker

A comprehensive web application for agile teams to estimate story points, manage multiple teams, integrate with JIRA, and generate sprint reports.

## 🎯 Core Features

### 1. **Task Estimation Calculator**
- Input developer, QA, and code review hours for each task
- Automatic story point calculation based on total hours
- Real-time capacity tracking and utilization metrics
- Editable task names and statuses

### 2. **Multi-Team Management**
- Create and manage multiple teams (API Team, Frontend Team, QA Team, etc.)
- Configure team-specific settings:
  - Number of team members
  - Sprint length (default: 10 days)
  - Learning/meeting days (default: 1 day)
- Automatic capacity calculation: **Story Points per member = Sprint Length - Learning Days**
- Edit team names inline with a simple click
- Delete teams when no longer needed

### 3. **JIRA Integration**
- Connect to JIRA Cloud using REST API
- Fetch issues automatically using JQL queries
- Import JIRA tasks directly into your teams
- Track JIRA issue keys alongside tasks
- Support for custom JQL queries

### 4. **Sprint Report Generation**
- Generate comprehensive sprint reports at the end of each sprint
- Export reports as CSV files
- Track metrics:
  - Story Points Planned vs Completed
  - Tasks Completed vs Remaining
  - Team Utilization Percentage
  - Hours Consumed
- Visual progress bars showing sprint completion
- Historical sprint tracking

### 5. **Data Persistence**
- All data saved to browser's localStorage
- Teams, tasks, and sprint history persist across sessions
- JIRA credentials securely stored locally

## 📊 Story Points Rules

| Hours | Story Points |
|-------|--------------|
| 1-8   | 1 point      |
| 9-16  | 2 points     |
| 17-32 | 3 points     |
| 33-40 | 5 points     |
| 40+   | Round up to next 8-hour block |

**Rule**: Always round up to the next story point tier

## 🧮 Sprint Capacity Formula

```
Individual Capacity = Sprint Length (days) - Learning Days
Team Capacity = Number of Members × Individual Capacity

Example:
- Team: 4 Members
- Sprint Length: 10 days
- Learning Days: 1 day
- Team Capacity = 4 × (10 - 1) = 36 story points
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- JIRA account (optional, for JIRA integration)

### Installation

1. **Clone or download** the project

2. **Install dependencies**:
```bash
npm install
```

3. **Start the development server**:
```bash
npm run dev
```

4. **Open your browser** and navigate to `http://localhost:5173`

### Build for Production

```bash
npm run build
```

The production-ready files will be in the `dist` folder.

### Deploy

```bash
npm run preview
```

## 📖 User Guide

### Teams Tab
1. Click **"+ Add Team"** to create a new team
2. Click on the team name to edit it inline (✏️ icon appears)
3. Adjust team members, sprint length, and learning days using the input fields
4. View real-time capacity calculations
5. Click **"Manage Tasks →"** to switch to the estimation tab for that team

### Estimation Tab
1. **Select a team** from the dropdown
2. View the sprint summary (Capacity, Planned, Remaining, Utilization)
3. Click **"+ Add Task"** to create a new task
4. Enter task details:
   - Click the task name to edit it
   - Enter Developer, QA, and Review hours
   - Select task status (Not Started, In Progress, Completed)
5. View automatic story point calculation for each task
6. Click **"📊 Generate Sprint Report"** to create a report

### JIRA Integration Tab
1. Enter your **JIRA domain** (e.g., `yourcompany.atlassian.net`)
2. Enter your **email** associated with JIRA
3. Generate an **API token**:
   - Go to [Atlassian API Tokens](https://id.atlassian.com/manage-profile/security/api-tokens)
   - Create a new token and copy it
4. Enter your **Project Key** (e.g., `QBIL`)
5. (Optional) Enter a custom **JQL query**
6. Click **"🔄 Sync with JIRA"** to fetch issues
7. Use the dropdown on each issue to import it to a specific team

### Sprint Reports Tab
1. View all generated sprint reports
2. See key metrics:
   - Planned vs Completed story points
   - Team utilization percentage
   - Task completion statistics
3. Click **"📥 Export CSV"** to download a detailed report
4. Expand **"View Task Details"** to see individual task statuses

## 🔗 JIRA Setup Guide

### Creating a JIRA API Token

1. Log in to your Atlassian account
2. Go to [https://id.atlassian.com/manage-profile/security/api-tokens](https://id.atlassian.com/manage-profile/security/api-tokens)
3. Click **"Create API token"**
4. Give it a name (e.g., "Qbil Tracker")
5. Copy the generated token
6. Paste it into the app's JIRA Integration tab

### JQL Query Examples

```jql
# Fetch issues from current sprint
project = QBIL AND sprint in openSprints()

# Fetch specific sprint
project = QBIL AND sprint = "Sprint 1"

# Fetch unassigned issues
project = QBIL AND assignee = EMPTY

# Fetch by status
project = QBIL AND status IN ("To Do", "In Progress")
```

## 🛠️ Tech Stack

- **React 18**: Modern UI library with hooks
- **Vite**: Lightning-fast build tool and dev server
- **Tailwind CSS**: Utility-first CSS framework
- **LocalStorage API**: Client-side data persistence
- **JIRA REST API**: Integration with Atlassian JIRA

## 📁 Project Structure

```
qbil-estimation-calculator/
├── src/
│   ├── App.jsx           # Main application component
│   ├── main.jsx          # React entry point
│   └── index.css         # Tailwind CSS styles
├── public/               # Static assets
├── index.html            # HTML entry point
├── package.json          # Dependencies and scripts
├── vite.config.js        # Vite configuration
├── tailwind.config.js    # Tailwind configuration
└── README.md             # This file
```

## 🎨 Features Showcase

### Editable Fields
- **Team Names**: Click on any team name to edit it inline
- **Task Names**: Click on task names in the estimation tab to rename them
- **All Numeric Fields**: Directly editable input fields for hours, members, sprint length

### Status Tracking
- Track task status: Not Started, In Progress, Completed
- Visual indicators for completed tasks
- Generate reports showing task status distribution

### Capacity Management
- Real-time capacity calculations
- Color-coded warnings (green for available, red for over capacity)
- Utilization percentage tracking

## 🔒 Security Notes

- JIRA credentials are stored in browser's localStorage only
- No data is sent to external servers (except JIRA API calls)
- API tokens should be kept secure and not shared
- Clear browser data to remove all stored information

## 🆘 Troubleshooting

### JIRA Connection Issues
- Verify your domain doesn't include `https://`
- Ensure your API token is valid and not expired
- Check that your email matches your JIRA account
- Verify you have permission to access the project

### Data Not Persisting
- Check if localStorage is enabled in your browser
- Ensure you're not in private/incognito mode
- Clear cache and reload if issues persist

## 🚀 Future Enhancements

- [ ] PDF report export
- [ ] Data visualization charts (burndown charts)
- [ ] Team velocity tracking
- [ ] Sprint comparison analytics
- [ ] Export/import team configurations
- [ ] Push story points back to JIRA
- [ ] Slack/Teams integration for notifications
- [ ] User authentication and cloud sync

## 📝 License

MIT

## 🤝 Contributing

Feel free to submit issues, fork the repository, and create pull requests for any improvements.

## 📧 Support

For questions or support, please open an issue in the repository.

---

**Built with ❤️ for agile teams at Qbil**
