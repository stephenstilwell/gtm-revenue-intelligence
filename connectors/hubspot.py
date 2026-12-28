"""Narrow, GET-only adapter for a single USD deals pipeline."""

import json
import os
import time
from datetime import datetime, timezone
from http.client import HTTPSConnection
from urllib.parse import urlencode

FIELDS = (
    "pipeline,dealstage,dealname,hubspot_owner_id,amount,deal_currency_code,"
    "hs_deal_stage_probability,closedate,createdate,notes_last_updated,hs_next_step"
)
STAGES = {
    "appointmentscheduled": ("Discovery", "open"),
    "qualifiedtobuy": ("Discovery", "open"),
    "presentationscheduled": ("Evaluation", "open"),
    "decisionmakerboughtin": ("Proposal", "open"),
    "contractsent": ("Negotiation", "open"),
    "closedwon": ("Closed won", "won"),
    "closedlost": ("Closed lost", "lost"),
}


def fetch_page(token, params):
    # Never follow redirects or use next.link with the bearer token.
    for attempt in range(4):
        client = HTTPSConnection("api.hubapi.com", timeout=30)
        try:
            client.request("GET", "/crm/objects/2026-09/0-3?" + urlencode(params),
                           headers={"Authorization": "Bearer " + token})
            response = client.getresponse()
            if response.status == 200:
                return json.load(response)
            delay = response.getheader("Retry-After") or str(2 ** attempt)
            if (attempt == 3 or response.status not in (429, 500, 502, 503, 504)
                    or not delay.isdigit() or int(delay) > 60):
                raise ValueError(f"HubSpot HTTP {response.status}. Check scopes or retry later.")
        finally:
            client.close()
        time.sleep(max(1, int(delay)))


def day(value):
    if not value:
        return ""
    if value.isdigit():
        return datetime.fromtimestamp(int(value) / 1000, timezone.utc).date()
    instant = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return (instant.astimezone(timezone.utc) if instant.tzinfo else instant).date()


def rows(pipeline, as_of, stages=STAGES):
    token = os.environ.get("HUBSPOT_ACCESS_TOKEN", "").strip()
    if not token:
        raise ValueError("Set HUBSPOT_ACCESS_TOKEN in the local process environment.")
    params = {"properties": FIELDS, "limit": 100, "archived": "false"}
    cursors = set()
    while True:
        page = fetch_page(token, params)
        for record in page["results"]:
            p = record["properties"]
            if p["pipeline"] != pipeline:
                continue
            stage, status = stages.get(p["dealstage"], ("", ""))
            activity = day(p.get("notes_last_updated") or p.get("createdate"))
            yield {
                "id": record["id"], "account": p.get("dealname"),
                "owner": p.get("hubspot_owner_id"), "stage": stage, "status": status,
                "amount": p.get("amount"), "currency": p.get("deal_currency_code") or "USD",
                "probability": p.get("hs_deal_stage_probability"),
                "createdDate": str(day(p.get("createdate"))),
                "closeDate": str(day(p.get("closedate"))),
                "idleDays": (as_of - activity).days if activity else None,
                "nextStep": p.get("hs_next_step"),
            }
        after = page.get("paging", {}).get("next", {}).get("after")
        if after is None:
            return
        if not after or after in cursors:
            raise ValueError("Invalid HubSpot cursor. Import stopped.")
        cursors.add(after)
        params["after"] = after
