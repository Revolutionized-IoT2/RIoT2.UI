export const Constants = {
    // Anonymous; read same-origin, through the UI image's /api proxy (design 7.5).
    urlSecurityInfo: "/api/security/info",
    urlGetDashboardConfigurationWithHistory: "/api/dashboard/configuration?history=true",
    urlGetReportHistory: "/api/dashboard/report/{id}/history",
    urlGetDashboardStates: "/api/dashboard/reports",
    urlGetNodes: "/api/nodes",
    urlGetReportTemplates: "/api/nodes/report/templates",
    urlGetCommandTemplates: "/api/nodes/command/templates",
    urlGetReportOrCommandState: "/api/nodes/{type}/{id}/state",
    urlGetNodeConfiguration: "/api/nodes/{id}/configuration",
    urlGetNodeDevicesStatus: "/api/nodes/{id}/devices/status",
    urlSaveNodeConfiguration: "/api/nodes/configuration",
    urlGetVariableTemplates: "/api/nodes/variable/templates",
    urlGetVariables: "/api/nodes/variables",
    urlSaveVariable: "/api/nodes/variable/save",
    urlDeleteVariable: "/api/v2/variables/{id}",
    urlGetNodeDeviceTemplates: "/api/nodes/{id}/device/templates",
    // A node's documents, such as the EV charging cost report (RIoT2.Core 2.5.0).
    urlNodeDocuments: "/api/nodes/{id}/documents",
    urlNodeDocument: "/api/nodes/{id}/documents/{name}",
    // A node's stored image, such as a camera snapshot, when the browser can't reach the node (remote access).
    urlNodeDownload: "/api/nodes/{id}/downloads/{name}",
    // A device's sign-in with its provider ("Connect to Netatmo"); the provider returns to the orchestrator's /api/oauth/callback.
    urlStartDeviceAuthorization: "/api/nodes/{nodeId}/devices/{deviceId}/authorization",
    urlCheckPlugin: "/api/nodes/checkplugin",
    urlValidateCron: "/api/nodes/validatecron",
    // Commands with a delivery status and the outbox (design 7.1).
    urlCommands: "/api/v2/commands",
    urlCommandDelivery: "/api/v2/commands/{id}",
    urlOutboxSummary: "/api/v2/outbox/summary",
    // The system health page (I46).
    urlSystemHealth: "/api/v2/system/health",
    // Recent warnings and errors, and restarts (I67).
    urlSystemLogs: "/api/v2/system/logs",
    urlNodeLogs: "/api/v2/nodes/{id}/logs",
    urlRestartNode: "/api/v2/nodes/{id}/restart",
    urlRestartDevice: "/api/v2/nodes/{id}/devices/{deviceId}/restart",
    // Configuration sync per node (design 7.2).
    urlNodesSync: "/api/v2/nodes/sync",
    urlConnectors: "/api/v2/connectors",
    urlApplyNodeConfiguration: "/api/v2/nodes/{id}/configuration/apply",

    urlDeleteNodeById: "/api/v2/nodes/{id}",
    urlGetNodesOnline: "/api/nodes/online",
    urlSaveDashboard: "/api/dashboard/configuration",

    urlGetMatterStatus: "/api/matter/status",
    urlGetMatterConfiguration: "/api/matter/configuration",
    urlSaveMatterConfiguration: "/api/matter/configuration",
    urlGetMatterQr: "/api/matter/qr",
    urlOpenMatterCommissioning: "/api/v2/matter/commissioning/open",
    urlRefreshMatterDevices: "/api/v2/matter/devices/refresh",
    urlResetMatter: "/api/v2/matter/reset",

    urlGetBackups: "/api/v2/backups",
    urlCreateBackup: "/api/v2/backup",
    urlRestoreBackup: "/api/v2/restore",
    urlRestoreSavedBackup: "/api/v2/backups/{name}/restore",
    urlDownloadBackup: "/api/v2/backups/{name}",

    // The workflow designer (ADR 0016), the same in both workflow modes.
    urlWorkflows: "/api/workflows",
    urlWorkflowStatus: "/api/workflows/status",
    urlWorkflowCatalog: "/api/workflows/catalog",
    urlWorkflowTemplates: "/api/workflows/templates",
    urlImportWorkflow: "/api/workflows/import",
    urlWorkflowRuns: "/api/workflows/runs",
    urlWorkflowRun: "/api/workflows/runs/{id}",
    urlCancelWorkflowRun: "/api/workflows/runs/{id}/cancel",
    urlWorkflow: "/api/workflows/{id}",
    urlWorkflowVersions: "/api/workflows/{id}/versions",
    urlExportWorkflow: "/api/workflows/{id}/export",
    urlPublishWorkflow: "/api/workflows/{id}/publish",
    urlRetractWorkflow: "/api/workflows/{id}/retract",
    // Language model connections for the Run LLM step, and their usage.
    urlLlmConnections: "/api/llm/connections",
    urlLlmConnection: "/api/llm/connections/{id}",
    urlTestLlmConnection: "/api/llm/connections/{id}/test",
    urlLlmUsage: "/api/llm/usage",
    // The MCP server's AI access page (ADR 0018).
    urlMcpStatus: "/api/v2/mcp/status",
    urlMcpConfiguration: "/api/v2/mcp/configuration",
    urlMcpActivity: "/api/v2/mcp/activity",
    urlDashboardCards: "/api/v2/dashboard/cards",
    urlDashboardVersions: "/api/v2/dashboard/versions",
    urlDashboardVersionRestore: "/api/v2/dashboard/versions/{id}/restore",
    // Forecasts and command plans (ADR 0019).
    urlForecasts: "/api/v2/forecasts",
    urlCommandPlans: "/api/v2/command-plans",
    urlCommandPlan: "/api/v2/command-plans/{id}",

    topicReport: "riot2/node/+/report",
    topicCommand: "riot2/node/{id}/command",
    topicConfigure: "riot2/node/{id}/configuration",
    topicOnline: "riot2/node/{id}/online",
    topicOrchestratorOnline: "riot2/orchestrator/online",
    /** The orchestrator's notice after every dashboard change (I60): { versionId, savedAt, source }. */
    topicDashboardChanged: "riot2/orchestrator/dashboard",
    //https://github.com/json-editor/json-editor
    nodeConfigurationSchema: {
        type: "object",
        title: "Node configuration",
        properties: {
            name: {
                title: "Node name",
                type: "string"
            },
            id: {
                title: "Node Id",
                description: "Id must be same as defined in node's configuration",
                type: "string"
            },
            deviceConfigurations: {
                title: "Node devices",
                type: "array",
                items: []
             }
        }
    }
} as const;