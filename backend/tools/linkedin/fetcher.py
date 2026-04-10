"""LinkedIn data fetcher — placeholder for future implementation."""
from typing import List, Dict, Optional
from vtutils.vtlogger import getLog

log = getLog("linkedin_fetcher")


def get_linkedin_client(config: dict) -> Optional[object]:
    log.warning("linkedin_not_implemented")
    return None


def fetch_posts_for_phrase(
    client,
    phrase: str,
    limit: int = 25,
) -> List[Dict]:
    """Placeholder — will implement LinkedIn search later."""
    return []
