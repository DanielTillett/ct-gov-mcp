// Not registered as a tool. Kept so that direct imports of this file continue to work.
// The registered ct_gov_studies tool and both report layouts use study-details.ts.
import { ToolDefinition, ToolHandler } from '../types.js';
import { fetchStudy, formatLegacyStudyDetails } from './study-details.js';

export const definition: ToolDefinition = {
  name: 'ct_gov_get_study',
  description: 'Retrieve detailed information for a single clinical trial by NCT ID from ClinicalTrials.gov. Returns comprehensive study data including protocol details, design, outcomes, eligibility criteria, locations, and contact information.',
  inputSchema: {
    type: 'object',
    properties: {
      nctId: {
        type: 'string',
        description: 'NCT Number of the study (e.g., NCT00841061, NCT04000165)',
        pattern: '^[Nn][Cc][Tt]0*[1-9]\\d{0,7}$'
      },
      format: {
        type: 'string',
        description: 'Response format',
        enum: ['json', 'csv', 'json.zip', 'fhir.json', 'ris'],
        default: 'json'
      },
      markupFormat: {
        type: 'string',
        description: 'Format of markup fields (applies to json format only)',
        enum: ['markdown', 'legacy'],
        default: 'markdown'
      },
      fields: {
        type: 'array',
        items: { type: 'string' },
        description: 'Specific fields to return (if unspecified, all fields returned). Examples: ["NCTId", "BriefTitle", "Reference"] or ["ConditionsModule", "EligibilityModule"]',
        minItems: 1
      }
    },
    required: ['nctId']
  },
  examples: [
    {
      description: "Get complete study information",
      usage: { 
        "nctId": "NCT00841061" 
      },
      response: "# Clinical Trial Details: NCT00841061\n\n**Study Title:** Cereals as a Source of Iron for Breastfed Infants\n**Status:** COMPLETED\n**Study Type:** INTERVENTIONAL\n**Phase:** NA\n\n## Study Overview\n\n**Lead Sponsor:** National Institutes of Health (NIH)\n**Study Start:** July 2003\n**Primary Completion:** May 2006 (ACTUAL)\n\n## Study Design\n- **Allocation:** Randomized\n- **Intervention Model:** Parallel\n- **Primary Purpose:** Prevention\n- **Masking:** Quadruple (Participant, Care Provider, Investigator, Outcomes Assessor)\n- **Enrollment:** 111 participants (ACTUAL)\n\n## Conditions\n- Iron Deficiency\n\n## Primary Outcomes\n- **Measure:** plasma ferritin\n- **Time Frame:** 280 days\n\n## Locations\n- **Facility:** University of Iowa, Iowa City, Iowa, United States\n\n**ClinicalTrials.gov Link:** [NCT00841061](https://clinicaltrials.gov/study/NCT00841061)"
    },
    {
      description: "Get specific fields only",
      usage: { 
        "nctId": "NCT04000165",
        "fields": ["BriefTitle", "ConditionsModule", "StatusModule"]
      },
      response: "# Clinical Trial Details: NCT04000165\n\n**Study Title:** [Brief Title from API]\n**Status:** [Status from API]\n\n## Conditions\n[Conditions from API]\n\n**ClinicalTrials.gov Link:** [NCT04000165](https://clinicaltrials.gov/study/NCT04000165)"
    }
  ]
};

export const handler: ToolHandler = (args: any): Promise<string> =>
  fetchStudy(args, formatLegacyStudyDetails);
