"""
Builds data/industries.json: growth by industry, headline figures and selected prices.

The page and any other system read this one file. If a source file is missing a
row or a number, this raises an error, so the refresh stops and the last good
file stays in place.
"""

import json
import math
import re
from pathlib import Path
from typing import Dict, List

import pandas as pd

QUARTERS_SHOWN = 12
REAL_GDP_ROW = "GDP In Chained (2015) Dollars"

# (row in the GDP file, label on the page, related rows in the CPI file)
INDUSTRIES = [
    ("Manufacturing", "Manufacturing", {}),
    ("Construction", "Construction", {}),
    ("Utilities", "Utilities", {"Electricity": "Electricity", "Water Supply": "Water", "Gas": "Gas"}),
    ("Wholesale Trade", "Wholesale trade", {}),
    ("Retail Trade", "Retail trade", {"Food Excl Food & Beverage Serving Services": "Food bought from shops"}),
    (
        "Transportation & Storage",
        "Transportation and storage",
        {"Petrol": "Petrol", "Airfares": "Airfares", "Bus & Train Fares": "Bus and train fares"},
    ),
    ("Accommodation", "Accommodation", {}),
    (
        "Food & Beverage Services",
        "Food and beverage services",
        {
            "Hawker Centres": "Hawker centres",
            "Food Courts, Coffee Shops & Kiosks": "Food courts and coffee shops",
            "Restaurants": "Restaurants",
        },
    ),
    ("Information & Communications", "Information and communications", {}),
    ("Finance & Insurance", "Finance and insurance", {}),
    ("Real Estate", "Real estate", {"Actual Rentals For Housing": "Home rents"}),
    ("Professional Services", "Professional services", {}),
    ("Administrative & Support Services", "Administrative and support services", {}),
    ("Education", "Education", {"Education": "Education fees and services"}),
    (
        "Health & Social Services",
        "Health and social services",
        {"Inpatient Care Services": "Hospital stays", "Outpatient Care Services": "Outpatient care"},
    ),
    ("Arts, Entertainment & Recreation", "Arts, entertainment and recreation", {}),
    ("Public Administration & Defence", "Public administration and defence", {}),
]

SELECTED_PRICES = {
    "Petrol": "Petrol",
    "Airfares": "Airfares",
    "Transport": "Transport overall",
    "Food": "Food",
    "Health": "Health",
    "Housing & Utilities": "Housing and utilities",
    "Education": "Education",
}

_QUARTER_MONTHS = {1: "January to March", 2: "April to June", 3: "July to September", 4: "October to December"}
_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
_MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]


def _quarters(df: pd.DataFrame) -> List[str]:
    """Quarter columns such as 20263Q, oldest first."""
    return sorted(c for c in df.columns if re.fullmatch(r"\d{4}[1-4]Q", c))


def _months(df: pd.DataFrame) -> List[str]:
    """Month columns such as 2026Nov, oldest first."""
    columns = [c for c in df.columns if re.fullmatch(r"\d{4}(" + "|".join(_MONTHS) + ")", c)]
    return sorted(columns, key=lambda c: (int(c[:4]), _MONTHS.index(c[4:])))


def _quarter_period(column: str) -> Dict[str, str]:
    year, quarter = column[:4], int(column[4])
    return {
        "id": f"{year}-Q{quarter}",
        "short": f"Q{quarter} {year}",
        "label": f"{_QUARTER_MONTHS[quarter]} {year}",
    }


def _month_period(column: str) -> Dict[str, str]:
    month = _MONTHS.index(column[4:])
    return {"id": f"{column[:4]}-{month + 1:02d}", "label": f"{_MONTH_NAMES[month]} {column[:4]}"}


def _row(df: pd.DataFrame, name: str) -> pd.Series:
    matches = df[df["DataSeries"].str.strip() == name]
    if matches.empty:
        raise ValueError(f"Row not found in source file: {name!r}")
    return matches.iloc[0]


def _number(row: pd.Series, column: str) -> float:
    value = pd.to_numeric(row[column], errors="coerce")
    if value is None or not math.isfinite(value):
        raise ValueError(f"No number for {str(row['DataSeries']).strip()!r} in {column}")
    return float(value)


def _status(growth: float, economy: float) -> str:
    if growth < 0:
        return "shrinking"
    if growth == 0:
        return "flat"
    if growth > economy:
        return "growing faster than the economy"
    if growth < economy:
        return "growing slower than the economy"
    return "growing in line with the economy"


def build_industry_payload(gdp: pd.DataFrame, cpi: pd.DataFrame, unemployment: pd.DataFrame) -> Dict:
    # The GDP file holds two blocks. Rows from REAL_GDP_ROW on have price changes removed.
    names = gdp["DataSeries"].str.strip()
    starts = gdp.index[names == REAL_GDP_ROW]
    if len(starts) == 0:
        raise ValueError(f"Row not found in source file: {REAL_GDP_ROW!r}")
    real = gdp.loc[starts[0]:]

    quarters = _quarters(gdp)[-QUARTERS_SHOWN:]
    if len(quarters) < QUARTERS_SHOWN:
        raise ValueError("Not enough quarters in the GDP file")
    economy = [_number(_row(real, REAL_GDP_ROW), q) for q in quarters]

    months = _months(cpi)
    latest_month, previous_month = months[-1], months[-2]

    def yearly_change(name: str, column: str) -> float:
        row = _row(cpi, name)
        year_ago = f"{int(column[:4]) - 1}{column[4:]}"
        return round((_number(row, column) / _number(row, year_ago) - 1) * 100, 1) + 0.0

    industries = []
    for source_name, label, prices in INDUSTRIES:
        row = _row(real, source_name)
        growth = [_number(row, q) for q in quarters]
        industries.append(
            {
                "id": re.sub(r"[^a-z]+", "-", label.lower()),
                "name": label,
                "latest": growth[-1],
                "status": _status(growth[-1], economy[-1]),
                "growth": growth,
                "relatedPrices": [
                    {"name": shown, "change": yearly_change(name, latest_month)} for name, shown in prices.items()
                ],
            }
        )
    industries.sort(key=lambda item: -item["latest"])

    jobs = _row(unemployment, "Total Unemployment Rate, (SA)")
    jobs_quarters = _quarters(unemployment)

    prices = [
        {"name": shown, "change": yearly_change(name, latest_month)} for name, shown in SELECTED_PRICES.items()
    ]
    prices.sort(key=lambda item: -item["change"])

    return {
        "source": "https://data.gov.sg",
        "unit": "Percent. Growth and prices are changes from a year ago. Growth has price changes removed.",
        "headline": {
            "growth": {
                "value": economy[-1],
                "previous": economy[-2],
                "period": _quarter_period(quarters[-1]),
            },
            "inflation": {
                "value": yearly_change("All Items", latest_month),
                "previous": yearly_change("All Items", previous_month),
                "period": _month_period(latest_month),
                "previousPeriod": _month_period(previous_month),
            },
            "unemployment": {
                "value": _number(jobs, jobs_quarters[-1]),
                "previous": _number(jobs, jobs_quarters[-2]),
                "period": _quarter_period(jobs_quarters[-1]),
            },
        },
        "quarters": [_quarter_period(q) for q in quarters],
        "economy": economy,
        "industries": industries,
        "prices": prices,
    }


def write_industry_payload(data_dir: str, output_dir: str) -> str:
    source = Path(data_dir)
    payload = build_industry_payload(
        pd.read_csv(source / "gdp.csv"),
        pd.read_csv(source / "cpi.csv"),
        pd.read_csv(source / "unemployment.csv"),
    )
    target = Path(output_dir)
    target.mkdir(parents=True, exist_ok=True)
    path = target / "industries.json"
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return str(path)
