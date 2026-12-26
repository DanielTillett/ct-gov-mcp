# Unofficial ClinicalTrials.gov MCP server

Find registered studies, retrieve a record by NCT number or request suggestions for a search term.

Use `search` to get an NCT number and `get` to read the record. For `suggest`, supply an input string and a supported dictionary.

## Connect a client

Use Node.js 26 or later. Run these commands in the repository directory.

```sh
npm ci
npm run build
```

Replace `/absolute/path/to` with the directory that contains your checkout. Add this entry to your client’s Model Context Protocol (MCP) configuration. The client starts the server over standard input and output.

```json
{
  "mcpServers": {
    "ctgov": {
      "command": "node",
      "args": [
        "/absolute/path/to/ct-gov-mcp/build/index.js"
      ]
    }
  }
}
```

## Try a request

Select `ct_gov_studies` in your MCP client. Pass this JSON as the tool arguments.

```json
{
  "method": "search",
  "condition": "migraine",
  "pageSize": 1
}
```

## Use with BioClaw

Set `CTGOV_MCP_SERVER_PATH` in BioClaw’s `.env` to the absolute path of this checkout. Run `npm run test:drug-regulatory` from BioClaw to check the [whole suite](https://github.com/DanielTillett/bioclaw/blob/main/docs/servers.md). Prepare the other servers in the suite first.

## Operation reference

The server exposes 1 tool and 3 operations.

### `ct_gov_studies`

Pass one of these values in `method`. Use `tools/list` to check the input schema. Each row shows the other fields in one example request. A dash means the example used only `method`.

| Method | Example fields |
| --- | --- |
| `search` | `condition`, `pageSize` |
| `suggest` | `input`, `dictionary` |
| `get` | `nctId` |

## Request parameters

Use `ct_gov_studies` for all three methods. Start with `search` to find studies. Use `suggest` to check a search term or `get` to retrieve one study by its NCT number.

### Search

Use the following fields to narrow the results.

#### Core Search Parameters
- **`condition`** - Medical condition (e.g., "Diabetes Mellitus Type 2"). Use OR operator to combine multiple conditions (e.g., "obesity OR weight loss")
- **`term`** - Additional search terms (e.g., "Hypertension"). Use OR operator to combine multiple terms (e.g., "diabetes OR hypertension")
- **`intervention`** - Treatment/drug name (e.g., "Aspirin"). Use OR operator to combine multiple interventions (e.g., "semaglutide OR liraglutide")
- **`titles`** - Search in study titles/acronyms. Use OR operator to combine multiple terms
- **`outc`** - Search in outcomes. Use OR operator to combine multiple terms
- **`id`** - Search by study ID, NCT ID, or acronym. Use OR operator to combine multiple IDs
- **`complexQuery`** - Advanced search expressions using CT.gov operators

#### Complex Query Support
Use advanced CT.gov search operators for sophisticated queries:

**Boolean Operators:** AND, OR, NOT, parentheses () for grouping
**Context Operators:** AREA[field] (search specific fields), SEARCH[context] (nested search contexts)
**Range Operators:** RANGE[start, end] (date/number ranges, use MAX/MIN for open ranges)
**Source Operators:** EXPANSION[source] (concept expansion), TILT[field] (tilted search)
**Special Operators:** MISSING (null values), quotes for exact phrases

**Available AREA fields:** Phase, StdAge, DesignAllocation, DesignMasking, DesignInterventionModel, DesignPrimaryPurpose, StudyType, InterventionType, LeadSponsorClass, InterventionName, DesignObservationalModel, DesignTimePerspective, DesignWhoMasked, StudyFirstPostDate, etc.

#### OR Operator Support
All text-based and enum parameters now support the OR operator for powerful multi-value searches:

**Text Parameters with OR Support:**
- `condition`: `"obesity OR weight loss"` - Find studies for multiple related conditions
- `intervention`: `"semaglutide OR liraglutide OR tirzepatide"` - Search multiple drugs at once
- `term`: `"diabetes OR hypertension"` - Combine multiple search terms
- `location`: `"US OR Canada"` - Search multiple locations simultaneously
- `lead`: `"Pfizer OR Merck"` - Find studies from multiple sponsors

**Enum Parameters with OR Support:**
- `status`: `"recruiting OR active_not_recruiting"` - Find all active studies
- `funderType`: `"nih OR industry"` - Combine funding sources
- `ages`: `"child OR adult"` - Target multiple age groups
- `studyType`: `"interventional OR observational"` - Search across study types
- `allocation`: `"randomized OR nonrandomized"` - Include multiple designs
- `masking`: `"double OR triple"` - Find various blinding approaches

**Why Use OR Operators:**
- **Increased Results**: `"obesity"` (438 studies) vs `"obesity OR weight loss"` (479 studies)
- **Precise Targeting**: Search related conditions without multiple queries
- **Efficiency**: One search instead of multiple separate searches
- **Comprehensive Coverage**: Ensure you don't miss relevant studies

#### Advanced Filtering
- **`phase`** - Clinical trial phases (PHASE0, PHASE1, PHASE2, PHASE3, PHASE4, EARLY_PHASE1, NA)
- **`status`** - Recruitment status including expanded access programs. Supports OR combinations (e.g., "recruiting OR active_not_recruiting")
- **`ages`** - Age groups (child, adult, older_adult) or custom ranges. Supports OR combinations (e.g., "child OR adult")
- **`sex`** - Gender filter (all, m, f)
- **`location`** - Geographic filtering (city, state, country). Supports OR combinations (e.g., "Texas OR California")
- **`lead`** - Lead sponsor organizations. Supports OR combinations (e.g., "Pfizer OR Merck")
- **`healthy`** - Studies accepting healthy volunteers
- **`studyType`** - Study methodology (interventional, observational, expanded access).Supports OR combinations (e.g., "interventional OR observational")
- **`funderType`** - Funding sources (NIH, federal, industry, other). Supports OR combinations (e.g., "nih OR industry")
- **`results`** - Studies with/without published results
- **`docs`** - Document availability (protocol, statistical plans, consent forms)
- **`violation`** - FDA compliance/violation filtering

#### Study Design Filtering
- **`allocation`** - Randomization method (randomized, nonrandomized, na)
- **`masking`** - Blinding design (none, single, double, triple, quadruple)
- **`assignment`** - Intervention strategy (single, parallel, crossover, factorial, sequential)
- **`purpose`** - Research intent (treatment, prevention, diagnostic, supportive, screening)
- **`model`** - Observational study design (cohort, casecontrol, caseonly, casecrossover)
- **`interventionType`** - Type of intervention (drug, device, biological, procedure, behavioral)
- **`timePerspective`** - Study time perspective (retrospective, prospective, crosssectional)
- **`whoMasked`** - Who is blinded (participant, careprovider, investigator, outcomesassessor)

#### Temporal Filtering
- **`start`** - Study start date ranges
- **`primComp`** - Primary completion date ranges
- **`firstPost`** - Study first posted date ranges
- **`resFirstPost`** - Results first posted date ranges
- **`lastUpdPost`** - Last update posted date ranges
- **`studyComp`** - Study completion date ranges

#### Results Control & Pagination
- **`sort`** - Sort by relevance, dates, enrollment count
- **`limit`** - Number of results (1-100, default: 10) - DEPRECATED: Use pageSize instead
- **`pageSize`** - Number of results per page (1-100, default: 10)
- **`pageToken`** - Token for pagination (from previous nextPageToken)
- **`countTotal`** - Whether to include total count in response (default: true)

#### Examples

**Basic Search:**
```json
{
  "method": "search",
  "condition": "Heart Failure",
  "phase": "PHASE2",
  "status": "recruiting",
  "ages": "adult",
  "location": "United States",
  "allocation": "randomized",
  "masking": "double",
  "purpose": "treatment",
  "pageSize": 20
}
```

**Complex Query Examples:**
```json
{
  "method": "search",
  "complexQuery": "(diabetes OR \"metabolic syndrome\") AND AREA[Phase]PHASE2",
  "pageSize": 10
}
```

```json
{
  "method": "search",
  "complexQuery": "AREA[InterventionName]aspirin AND NOT placebo",
  "pageSize": 15
}
```

```json
{
  "method": "search",
  "complexQuery": "cancer AND SEARCH[Location](AREA[LocationCity]Boston AND AREA[LocationState]Massachusetts)",
  "pageSize": 20
}
```

**Date Range Search:**
```json
{
  "method": "search",
  "complexQuery": "diabetes AND AREA[StudyFirstPostDate]RANGE[2020-01-01, MAX]",
  "pageSize": 25
}
```

**Pagination Example:**
```json
{
  "method": "search",
  "condition": "diabetes",
  "pageSize": 50,
  "pageToken": "eyJ0b2tlbiI6ImFiYzEyMyIsInBhZ2UiOjJ9",
  "countTotal": true
}
```

**Advanced Filtering:**
```json
{
  "method": "search",
  "condition": "cancer",
  "interventionType": "drug",
  "sex": "f",
  "studyType": "interventional",
  "pageSize": 15
}
```

**OR Operator Examples:**
```json
{
  "method": "search",
  "condition": "obesity OR weight loss",
  "intervention": "semaglutide OR liraglutide OR tirzepatide",
  "status": "recruiting OR active_not_recruiting",
  "location": "US OR Canada",
  "pageSize": 20
}
```

```json
{
  "method": "search",
  "condition": "diabetes OR hypertension",
  "funderType": "nih OR industry",
  "ages": "adult OR older_adult",
  "studyType": "interventional OR observational",
  "pageSize": 25
}
```

```json
{
  "method": "search",
  "intervention": "aspirin OR ibuprofen OR acetaminophen",
  "phase": "PHASE2",
  "allocation": "randomized OR nonrandomized",
  "masking": "double OR triple",
  "pageSize": 15
}
```

### Suggest Method (`method: "suggest"`)

Get accurate terminology from ClinicalTrials.gov dictionaries:

#### Parameters
- **`input`** - Search text (minimum 2 characters)
- **`dictionary`** - Dictionary type:
  - `Condition` - Medical conditions and diseases
  - `InterventionName` - Treatments, drugs, and interventions
  - `LeadSponsorName` - Organizations and companies
  - `LocationFacility` - Medical facilities and institutions

#### Examples
```json
{
  "input": "diab",
  "dictionary": "Condition"
}
```

Returns suggestions like: "Diabetes Mellitus", "Diabetes Mellitus Type 1", "Diabetes Mellitus Type 2", etc.

### Get Study Method (`method: "get"`)

Retrieve comprehensive information for a specific clinical trial by NCT ID:

#### Parameters
- **`nctId`** (required) - NCT Number (e.g., NCT00841061, NCT04000165)
- **`format`** - Response format: `json`, `csv`, `json.zip`, `fhir.json`, `ris` (default: json)
- **`markupFormat`** - Markup format: `markdown`, `legacy` (default: markdown)
- **`fields`** - Specific fields to return (array, optional)

#### Features
- **Complete Study Information** - Protocol details, design, outcomes, eligibility
- **Multiple Formats** - JSON, CSV, FHIR, RIS export options
- **Rich Formatting** - Human-readable markdown output with proper enum formatting
- **Comprehensive Data** - All study sections including arms, interventions, locations
- **Error Handling** - Clear messages for invalid NCT IDs, redirects, or missing studies

#### Examples

**Get Complete Study Information:**
```json
{
  "nctId": "NCT00841061"
}
```

**Get Specific Study Sections:**
```json
{
  "nctId": "NCT04000165",
  "fields": ["BriefTitle", "StatusModule", "ConditionsModule", "EligibilityModule"]
}
```

**Export as CSV:**
```json
{
  "nctId": "NCT00841061",
  "format": "csv"
}
```

## Workflow examples

### Finding Diabetes Trials
1. **Get accurate condition name:**
   ```json
   {
     "method": "suggest",
     "input": "diab",
     "dictionary": "Condition"
   }
   ```

2. **Search for recruiting Phase 3 trials:**
   ```json
   {
     "method": "search",
     "condition": "Diabetes Mellitus Type 2",
     "phase": "PHASE3",
     "status": "recruiting",
     "pageSize": 10
   }
   ```

### Finding Obesity Drug Trials with OR Operators
1. **Find active obesity/weight loss drug trials in multiple phases:**
   ```json
   {
     "method": "search",
     "condition": "obesity OR weight loss",
     "interventionType": "drug",
     "phase": "PHASE2",
     "status": "recruiting OR active_not_recruiting",
     "location": "United States",
     "pageSize": 20
   }
   ```
   *Result: 32 active drug trials for obesity in the US*

2. **Search GLP-1 receptor agonists across multiple conditions:**
   ```json
   {
     "method": "search",
     "condition": "diabetes OR obesity OR weight loss",
     "intervention": "semaglutide OR liraglutide OR tirzepatide",
     "status": "recruiting OR active_not_recruiting",
     "pageSize": 25
   }
   ```
   *Result: Comprehensive coverage of all major GLP-1 trials*

### Advanced Complex Query Research
1. **Find Phase 2/3 diabetes or metabolic syndrome trials:**
   ```json
   {
     "method": "search",
     "complexQuery": "(diabetes OR \"metabolic syndrome\") AND (AREA[Phase]PHASE2 OR AREA[Phase]PHASE3)",
     "pageSize": 15
   }
   ```

2. **Find aspirin studies excluding placebo controls:**
   ```json
   {
     "method": "search",
     "complexQuery": "AREA[InterventionName]aspirin AND NOT placebo",
     "pageSize": 20
   }
   ```

### Location-Specific Research
1. **Find cancer immunotherapy trials in Boston:**
   ```json
   {
     "method": "search",
     "complexQuery": "cancer AND immunotherapy AND SEARCH[Location](AREA[LocationCity]Boston AND AREA[LocationState]Massachusetts)",
     "pageSize": 10
   }
   ```

### Recent Studies Research
1. **Find recent diabetes studies posted since 2020:**
   ```json
   {
     "method": "search",
     "complexQuery": "diabetes AND AREA[StudyFirstPostDate]RANGE[2020-01-01, MAX]",
     "pageSize": 25
   }
   ```

### Complete Research Workflow with Pagination
1. **Search with pagination:**
   ```json
   {
     "method": "search",
     "condition": "Cancer",
     "phase": "PHASE3",
     "status": "recruiting",
     "pageSize": 50,
     "countTotal": true
   }
   ```

2. **Navigate to next page using token:**
   ```json
   {
     "method": "search",
     "condition": "Cancer",
     "phase": "PHASE3",
     "status": "recruiting",
     "pageSize": 50,
     "pageToken": "eyJwYWdlIjoyLCJ0b2tlbiI6ImFiYzEyMyJ9"
   }
   ```

3. **Get detailed information for specific study:**
   ```json
   {
     "method": "get",
     "nctId": "NCT12345678"
   }
   ```

This provides comprehensive study details including protocol design, eligibility criteria, contact information, and current status.
