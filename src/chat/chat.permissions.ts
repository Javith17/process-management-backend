// Which screens let a user call each chatbot tool. A tool is offered to the LLM when the
// user's role has at least one of these screens. A tool that is missing here is never offered,
// so add a line whenever you add a tool to tools.yaml.
const ORDERS = ['orders', 'assembly']
const FINANCE = ['financeTransactions']

export const TOOL_SCREENS: Record<string, string[]> = {
    // orders
    'dashboard-summary': ORDERS,
    'list-orders': ORDERS,
    'get-order-progress': ORDERS,
    'list-order-parts': ORDERS,
    'list-order-boughtouts': ORDERS,
    'get-order-history': ORDERS,
    'list-overdue-items': [...ORDERS, 'stores'],
    'list-upcoming-deliveries': [...ORDERS, 'stores'],
    'list-parts-awaiting-receipt': [...ORDERS, 'stores'],
    'list-items-ready-for-assembly': [...ORDERS, 'stores'],
    'get-assembly-status': ORDERS,
    'get-order-details': ORDERS,
    'list-order-progress': ORDERS,
    'list-acceptance-status': ORDERS,
    'list-rescheduled-deliveries': ORDERS,
    'list-pending-documents': ORDERS,
    'list-recent-activity': ORDERS,
    // engineering
    'list-assemblies': ['assemblySettings', 'machines'],
    'get-assembly-contents': ['assemblySettings', 'machines'],
    'get-machine-structure': ['assemblySettings', 'machines'],
    'get-machine-requirements': ['assemblySettings', 'machines'],
    'find-item-usage': ['assemblySettings', 'machines', 'parts', 'boughtouts'],
    'get-part-processes': ['parts', 'process'],
    'list-machine-boughtouts': ['machines', 'boughtouts'],
    'list-processes': ['process', 'parts'],
    'list-attachments': ['parts', 'boughtouts', 'assemblySettings', 'machines'],
    // inventory
    'search-parts': ['parts', 'stores'],
    'list-low-stock-parts': ['parts', 'stores'],
    'search-boughtouts': ['boughtouts'],
    'list-machines': ['machines'],
    'list-machine-parts': ['machines', 'parts'],
    // sales
    'list-enquiries': ['enquiry'],
    'list-quotations': ['quotations'],
    'list-quotation-reminders': ['quotations'],
    'quotation-summary': ['quotations'],
    'search-customers': ['customer'],
    'get-quotation-details': ['quotations'],
    'list-quotation-revisions': ['quotations'],
    'list-spares-quotation-items': ['quotations'],
    'follow-up-performance': ['quotations'],
    'get-enquiry-details': ['enquiry'],
    'enquiry-summary': ['enquiry'],
    // purchase
    'search-vendors': ['vendor'],
    'compare-vendor-prices': ['vendor', 'parts'],
    'list-vendor-work': ['vendor'],
    'search-suppliers': ['supplier'],
    'list-supplier-items': ['supplier'],
    'list-purchase-orders': ORDERS,
    'list-delivery-challans': ORDERS,
    'list-vendor-quotations': ['quotations'],
    'list-supplier-quotations': ['quotations'],
    'delivery-performance': ['vendor', 'supplier'],
    'get-purchase-document-items': ORDERS,
    'list-vendor-invoices': ORDERS,
    // finance
    'list-transactions': FINANCE,
    'finance-summary': FINANCE,
    'get-budget-cap-status': ['financeBudgetCaps', ...FINANCE],
    'list-pending-payments': FINANCE,
    'list-invoices': FINANCE,
    'order-cost-summary': FINANCE,
    'list-party-payments': FINANCE,
    'list-unpaid-boughtouts': FINANCE,
    'get-invoice-items': FINANCE,
    'list-budget-caps': ['financeBudgetCaps', ...FINANCE],
    'list-finance-categories': ['financeCategories', ...FINANCE],
    // hr
    'get-daily-attendance': ['attendance'],
    'get-monthly-attendance': ['attendance'],
    'list-leave-requests': ['leave_request'],
    'list-attendance-entries': ['attendance'],
    // admin
    'list-users': ['users'],
    'list-roles': ['roles'],
    'list-custom-dashboards': ['dashboardBuilder'],
}

export function canUseTool(toolName: string, userScreens: Set<string>): boolean {
    return (TOOL_SCREENS[toolName] || []).some((screen) => userScreens.has(screen))
}