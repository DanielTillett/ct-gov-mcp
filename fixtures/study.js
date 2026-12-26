import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

// Offline stand-in for the single-study endpoint. The user agent is echoed for search requests.
const study = {
  protocolSection: {
    identificationModule: { nctId: 'NCT00000001', briefTitle: 'Brief title', officialTitle: 'Official title' },
    statusModule: {
      overallStatus: 'ACTIVE_NOT_RECRUITING', statusVerifiedDate: '2020-05-15',
      startDateStruct: { date: '2020-01-15', type: 'ACTUAL' },
    },
    sponsorCollaboratorsModule: {
      leadSponsor: { name: 'Example Sponsor', class: 'INDUSTRY' },
      collaborators: [{ name: 'Example Partner', class: 'NIH' }],
    },
    descriptionModule: { briefSummary: 'Example summary' },
    conditionsModule: { conditions: ['Condition A'], keywords: ['Keyword A'] },
    designModule: {
      studyType: 'INTERVENTIONAL', phases: ['PHASE1', 'PHASE2'],
      designInfo: { allocation: 'RANDOMIZED', maskingInfo: { masking: 'DOUBLE', whoMasked: ['PARTICIPANT', 'CARE_PROVIDER'] } },
      enrollmentInfo: { count: 1234, type: 'ESTIMATED' },
    },
    armsInterventionsModule: {
      interventions: [{ type: 'DRUG', name: 'Drug A', description: 'Daily dose', armGroupLabels: ['Arm 1', 'Arm 2'] }],
    },
    outcomesModule: { primaryOutcomes: [{ measure: 'Response', description: 'Rate', timeFrame: '12 weeks' }] },
    eligibilityModule: { eligibilityCriteria: 'Adults', healthyVolunteers: false, sex: 'ALL', minimumAge: '18 Years' },
    contactsLocationsModule: { locations: [{ facility: 'Site A', city: 'Sydney', country: 'Australia', status: 'RECRUITING' }] },
    oversightModule: { oversightHasDmc: true, isFdaRegulatedDrug: false },
  },
  derivedSection: { conditionBrowseModule: { meshes: [{ id: 'D1', term: 'Mesh A' }] } },
  hasResults: true,
};

globalThis.fetch = async (url, options) => {
  const agent = new Headers(options?.headers).get('User-Agent');
  if (agent !== 'ct.gov-mcp-server/' + version) throw new Error('Unexpected User-Agent: ' + agent);
  const path = new URL(url).pathname;
  if (path.endsWith('/studies')) throw new Error('sent ' + agent + ';');
  if (path.endsWith('/suggest')) return Response.json(['Test term']);
  return Response.json(study);
};
