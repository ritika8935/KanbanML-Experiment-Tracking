# WIP Limit Configuration (Layer 2)

DEFAULT_WIP_LIMITS = {
    "Backlog": 999,
    "Data Validation": 2,
    "Experiment Design": 3,
    "Running": 3,
    "Analysis": 2,
    "Deployed": 999,
    "Rejected": 999,
    "Backlogged-Inconclusive": 999,
}

TERMINAL_COLUMNS = {"Deployed", "Rejected", "Backlogged-Inconclusive", "Backlog"}

COLUMN_ORDER = [
    "Backlog",
    "Data Validation",
    "Experiment Design",
    "Running",
    "Analysis",
    "Deployed",
    "Rejected",
    "Backlogged-Inconclusive",
]

SWIMLANES = ["Experiments", "Data Pipeline", "Infrastructure", "Production Incidents"]

_current_limits = dict(DEFAULT_WIP_LIMITS)


def get_wip_limits():
    return dict(_current_limits)


def update_wip_limit(column: str, limit: int):
    if column not in DEFAULT_WIP_LIMITS:
        raise ValueError(f"Unknown column: {column}")
    _current_limits[column] = limit


def check_wip(column_name: str, current_count: int) -> dict:
    limit = _current_limits.get(column_name, 999)
    if column_name in TERMINAL_COLUMNS:
        return {'allowed': True, 'current': current_count, 'limit': limit}
    allowed = current_count < limit
    return {
        'allowed': allowed,
        'current': current_count,
        'limit': limit,
    }
