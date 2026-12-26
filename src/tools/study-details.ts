import { userAgent } from '../utils/version.js';
// Study model, request and report layouts for ClinicalTrials.gov single-study lookups.

export interface StudyResponse {
  protocolSection: {
    identificationModule: {
      nctId: string;
      orgStudyIdInfo?: { id: string };
      briefTitle: string;
      officialTitle?: string;
      acronym?: string;
      organization: { fullName: string; class: string };
    };
    statusModule: {
      overallStatus: string;
      whyStopped?: string;
      statusVerifiedDate?: string;
      startDateStruct?: { date: string; type?: string };
      primaryCompletionDateStruct?: { date: string; type?: string };
      completionDateStruct?: { date: string; type?: string };
      expandedAccessInfo?: { hasExpandedAccess: boolean };
    };
    sponsorCollaboratorsModule?: {
      leadSponsor: { name: string; class: string };
      collaborators?: Array<{ name: string; class: string }>;
      responsibleParty?: {
        type?: string;
        investigatorFullName?: string;
        investigatorTitle?: string;
        investigatorAffiliation?: string;
      };
    };
    descriptionModule?: {
      briefSummary?: string;
      detailedDescription?: string;
    };
    conditionsModule?: {
      conditions?: string[];
      keywords?: string[];
    };
    designModule?: {
      studyType: string;
      phases?: string[];
      designInfo?: {
        allocation?: string;
        interventionModel?: string;
        primaryPurpose?: string;
        maskingInfo?: {
          masking?: string;
          whoMasked?: string[];
        };
      };
      enrollmentInfo?: {
        count: number;
        type: string;
      };
    };
    armsInterventionsModule?: {
      armGroups?: Array<{
        label: string;
        type: string;
        description?: string;
        interventionNames?: string[];
      }>;
      interventions?: Array<{
        type: string;
        name: string;
        description?: string;
        armGroupLabels?: string[];
      }>;
    };
    outcomesModule?: {
      primaryOutcomes?: Array<{
        measure: string;
        description?: string;
        timeFrame?: string;
      }>;
      secondaryOutcomes?: Array<{
        measure: string;
        description?: string;
        timeFrame?: string;
      }>;
    };
    eligibilityModule?: {
      eligibilityCriteria?: string;
      healthyVolunteers?: boolean;
      sex?: string;
      minimumAge?: string;
      maximumAge?: string;
      stdAges?: string[];
    };
    contactsLocationsModule?: {
      overallOfficials?: Array<{
        name: string;
        affiliation?: string;
        role: string;
      }>;
      locations?: Array<{
        facility: string;
        city?: string;
        state?: string;
        country?: string;
        status?: string;
        geoPoint?: { lat: number; lon: number };
      }>;
    };
    referencesModule?: {
      references?: Array<{
        pmid?: string;
        type: string;
        citation: string;
      }>;
    };
    oversightModule?: {
      oversightHasDmc?: boolean;
      isFdaRegulatedDrug?: boolean;
      isFdaRegulatedDevice?: boolean;
      isUnapprovedDevice?: boolean;
    };
  };
  derivedSection?: {
    conditionBrowseModule?: {
      meshes?: Array<{ id: string; term: string }>;
      browseLeaves?: Array<{ name: string; asFound?: string; relevance: string }>;
    };
    interventionBrowseModule?: {
      meshes?: Array<{ id: string; term: string }>;
      browseLeaves?: Array<{ name: string; asFound?: string; relevance: string }>;
    };
  };
  hasResults: boolean;
}

export interface StudyParams {
  nctId: string;
  format?: 'json' | 'csv' | 'json.zip' | 'fhir.json' | 'ris';
  markupFormat?: 'markdown' | 'legacy';
  fields?: string[];
}

type Protocol = StudyResponse['protocolSection'];
type Status = Protocol['statusModule'];
type Design = NonNullable<Protocol['designModule']>;
type Location = NonNullable<NonNullable<Protocol['contactsLocationsModule']>['locations']>[number];

/** Request one study and pass JSON responses to the chosen formatter. */
export async function fetchStudy(params: StudyParams, formatStudy: (data: StudyResponse) => string): Promise<string> {
  const { nctId, format = 'json', markupFormat = 'markdown', fields } = params;

  // Validate NCT ID format
  const nctPattern = /^[Nn][Cc][Tt]0*[1-9]\d{0,7}$/;
  if (!nctPattern.test(nctId)) {
    throw new Error('Invalid NCT ID format. Must be in format NCT followed by 8 digits (e.g., NCT00841061)');
  }
  const studyId = nctId.toUpperCase();

  // Build query parameters
  const queryParams = new URLSearchParams();
  if (format !== 'json') {
    queryParams.append('format', format);
  }
  if (format === 'json' && markupFormat !== 'markdown') {
    queryParams.append('markupFormat', markupFormat);
  }
  if (fields && fields.length > 0) {
    queryParams.append('fields', fields.join(','));
  }

  const url = `https://clinicaltrials.gov/api/v2/studies/${studyId}${queryParams.toString() ? '?' + queryParams.toString() : ''}`;

  try {
    const response = await fetch(url, { headers: { 'User-Agent': userAgent } });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(`Study not found: ${studyId}. Please verify the NCT ID is correct.`);
      } else if (response.status === 301) {
        throw new Error(`Study ${studyId} has been redirected. This may be an alias - try the canonical NCT ID.`);
      }
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    // Handle non-JSON formats
    if (format !== 'json') {
      const data = await response.text();
      return `# Clinical Trial Data: ${studyId}\n\n**Format:** ${format.toUpperCase()}\n\n\`\`\`\n${data}\n\`\`\`\n\n${studyLink(studyId)}`;
    }

    return formatStudy(await response.json());

  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(`Failed to retrieve study data: ${String(error)}`);
  }
}

// Shared formatting

export function formatEnumValue(value: string): string {
  if (!value) return value;

  // Convert enum values to readable format
  return value
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function formatDate(dateStr: string): string {
  // Preserve the precision of calendar dates regardless of the host time zone.
  if (/^\d{4}$/.test(dateStr)) return dateStr;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr || 'Unknown';
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'long',
    day: /^\d{4}-\d{2}$/.test(dateStr) ? undefined : 'numeric'
  });
}

function studyLink(nctId: string): string {
  return `**ClinicalTrials.gov Link:** [${nctId}](https://clinicaltrials.gov/study/${nctId})`;
}

function bulletList(items: string[]): string {
  return items.map(item => `- ${item}\n`).join('');
}

function meshList(meshes: Array<{ id: string; term: string }>): string {
  return bulletList(meshes.map(mesh => `${mesh.term} (${mesh.id})`));
}

/** Title block. Layouts differ only in how they print the status code. */
function identificationSection(protocol: Protocol, statusLabel: string): string {
  const { identificationModule: identification, statusModule: status } = protocol;
  let content = `# Clinical Trial Details: ${identification.nctId}\n\n`;
  content += `**Study Title:** ${identification.briefTitle}\n`;
  if (identification.officialTitle && identification.officialTitle !== identification.briefTitle) {
    content += `**Official Title:** ${identification.officialTitle}\n`;
  }
  if (identification.acronym) content += `**Acronym:** ${identification.acronym}\n`;
  content += `**Status:** ${statusLabel}\n`;
  if (status.whyStopped) content += `**Why Stopped:** ${status.whyStopped}\n`;
  if (status.statusVerifiedDate) content += `**Status Verified:** ${formatDate(status.statusVerifiedDate)}\n`;
  return content;
}

function oversightLine(oversight: Protocol['oversightModule']): string {
  const items = [
    ['Data Monitoring Committee', oversight?.oversightHasDmc],
    ['FDA Regulated Drug', oversight?.isFdaRegulatedDrug],
    ['FDA Regulated Device', oversight?.isFdaRegulatedDevice],
    ['Unapproved Device', oversight?.isUnapprovedDevice],
  ].filter(([, value]) => value !== undefined)
    .map(([label, value]) => `${label}: ${value ? 'Yes' : 'No'}`);
  return items.length > 0 ? `**Oversight:** ${items.join(', ')}\n` : '';
}

function designInfoLines(info: Design['designInfo']): string {
  let content = '';
  if (info?.allocation) content += `- **Allocation:** ${formatEnumValue(info.allocation)}\n`;
  if (info?.interventionModel) content += `- **Intervention Model:** ${formatEnumValue(info.interventionModel)}\n`;
  if (info?.primaryPurpose) content += `- **Primary Purpose:** ${formatEnumValue(info.primaryPurpose)}\n`;
  if (info?.maskingInfo?.masking) {
    const whoMasked = info.maskingInfo.whoMasked ?? [];
    const detail = whoMasked.length > 0 ? ` (${whoMasked.map(w => formatEnumValue(w)).join(', ')})` : '';
    content += `- **Masking:** ${formatEnumValue(info.maskingInfo.masking)}${detail}\n`;
  }
  return content;
}

function locationList(locations: Location[]): string {
  return bulletList(locations.map(location => {
    const place = [location.city, location.state, location.country].filter(Boolean);
    return `**Facility:** ${location.facility}` +
      (place.length > 0 ? `, ${place.join(', ')}` : '') +
      (location.status ? ` (${formatEnumValue(location.status)})` : '');
  }));
}

// Layout used by the registered ct_gov_studies tool

export function formatStudyDetails(data: StudyResponse): string {
  const protocol = data.protocolSection;
  const conditions = protocol.conditionsModule?.conditions ?? [];
  const conditionMeshes = data.derivedSection?.conditionBrowseModule?.meshes ?? [];
  const interventionMeshes = data.derivedSection?.interventionBrowseModule?.meshes ?? [];
  const locations = protocol.contactsLocationsModule?.locations ?? [];

  return [
    identificationSection(protocol, formatEnumValue(protocol.statusModule.overallStatus)),
    studyTypeLines(protocol.designModule),
    '\n',
    overviewSection(protocol),
    designSection(protocol.designModule),
    conditions.length > 0 ? `## Conditions\n\n${bulletList(conditions)}\n` : '',
    conditionMeshes.length > 0 ? `## MeSH Terms (Conditions)\n\n${meshList(conditionMeshes)}\n` : '',
    interventionMeshes.length > 0 ? `## MeSH Terms (Interventions)\n\n${meshList(interventionMeshes)}\n` : '',
    interventionsSection(protocol.armsInterventionsModule),
    primaryOutcomesSection(protocol.outcomesModule),
    eligibilitySection(protocol.eligibilityModule),
    locations.length > 0 ? `## Locations\n\n${locationList(locations)}\n` : '',
    studyLink(protocol.identificationModule.nctId),
  ].join('');
}

function studyTypeLines(design: Protocol['designModule']): string {
  if (!design) return '';
  let content = `**Study Type:** ${formatEnumValue(design.studyType)}\n`;
  if (design.phases && design.phases.length > 0) {
    content += `**Phase:** ${design.phases.map(p => formatEnumValue(p)).join(', ')}\n`;
  }
  return content;
}

function overviewSection(protocol: Protocol): string {
  const sponsor = protocol.sponsorCollaboratorsModule;
  const status = protocol.statusModule;
  const dateLine = (label: string, value: Status['startDateStruct']) => value?.date
    ? `**${label}:** ${formatDate(value.date)}${value.type ? ` (${formatEnumValue(value.type)})` : ''}\n`
    : '';

  let content = `## Study Overview\n\n`;
  if (sponsor?.leadSponsor) {
    content += `**Lead Sponsor:** ${sponsor.leadSponsor.name} (${formatEnumValue(sponsor.leadSponsor.class)})\n`;
  }
  if (sponsor?.collaborators && sponsor.collaborators.length > 0) {
    content += `**Collaborators:** ${sponsor.collaborators.map(c => c.name).join(', ')}\n`;
  }
  content += dateLine('Study Start', status.startDateStruct);
  content += dateLine('Primary Completion', status.primaryCompletionDateStruct);
  content += dateLine('Study Completion', status.completionDateStruct);
  return content + oversightLine(protocol.oversightModule) + '\n';
}

function designSection(design: Protocol['designModule']): string {
  if (!design?.designInfo && !design?.enrollmentInfo) return '';
  let content = `## Study Design\n\n${designInfoLines(design.designInfo)}`;
  if (design.enrollmentInfo) {
    const { count, type } = design.enrollmentInfo;
    content += `- **Enrollment:** ${count.toLocaleString()} participants${type ? ` (${formatEnumValue(type)})` : ''}\n`;
  }
  return content + '\n';
}

function interventionsSection(arms: Protocol['armsInterventionsModule']): string {
  if (!arms?.interventions || arms.interventions.length === 0) return '';
  let content = `## Interventions\n\n`;
  arms.interventions.forEach(intervention => {
    content += `### ${formatEnumValue(intervention.type)}: ${intervention.name}\n`;
    if (intervention.description) content += `${intervention.description}\n`;
    if (intervention.armGroupLabels && intervention.armGroupLabels.length > 0) {
      content += `**Used in:** ${intervention.armGroupLabels.join(', ')}\n`;
    }
    content += `\n`;
  });
  return content;
}

function primaryOutcomesSection(outcomes: Protocol['outcomesModule']): string {
  if (!outcomes?.primaryOutcomes || outcomes.primaryOutcomes.length === 0) return '';
  let content = `## Primary Outcomes\n\n`;
  outcomes.primaryOutcomes.forEach((outcome, index) => {
    content += `${index + 1}. **Measure:** ${outcome.measure}\n`;
    if (outcome.description) content += `   **Description:** ${outcome.description}\n`;
    if (outcome.timeFrame) content += `   **Time Frame:** ${outcome.timeFrame}\n`;
    content += `\n`;
  });
  return content;
}

function eligibilitySection(eligibility: Protocol['eligibilityModule']): string {
  if (!eligibility) return '';
  let content = `## Eligibility Criteria\n\n`;
  if (eligibility.sex) content += `**Sex:** ${formatEnumValue(eligibility.sex)}\n`;
  if (eligibility.minimumAge || eligibility.maximumAge) {
    content += `**Age Range:** ${eligibility.minimumAge || 'No minimum'} to ${eligibility.maximumAge || 'No maximum'}\n`;
  }
  if (eligibility.healthyVolunteers !== undefined) {
    content += `**Healthy Volunteers:** ${eligibility.healthyVolunteers ? 'Yes' : 'No'}\n`;
  }
  if (eligibility.eligibilityCriteria) content += `\n**Criteria:**\n${eligibility.eligibilityCriteria}\n`;
  return content + '\n';
}

// Longer layout returned only by the unregistered ct-gov-get-study-tool entry point

export function formatLegacyStudyDetails(data: StudyResponse): string {
  const protocol = data.protocolSection;
  const conditions = protocol.conditionsModule?.conditions ?? [];
  const keywords = protocol.conditionsModule?.keywords ?? [];
  const conditionMeshes = data.derivedSection?.conditionBrowseModule?.meshes ?? [];
  const interventionMeshes = data.derivedSection?.interventionBrowseModule?.meshes ?? [];
  const description = protocol.descriptionModule;
  const locations = protocol.contactsLocationsModule?.locations ?? [];

  return [
    identificationSection(protocol, protocol.statusModule.overallStatus),
    legacyStudyTypeLines(protocol.designModule),
    legacyOverviewSection(protocol),
    legacyDesignSection(protocol.designModule),
    description?.briefSummary ? `\n## Summary\n\n${description.briefSummary}\n` : '',
    description?.detailedDescription ? `\n## Detailed Description\n\n${description.detailedDescription}\n` : '',
    conditions.length > 0 ? `\n## Conditions\n${bulletList(conditions)}` : '',
    keywords.length > 0 ? `\n## Keywords\n${bulletList(keywords)}` : '',
    conditionMeshes.length > 0 ? `\n## MeSH Terms (Conditions)\n${meshList(conditionMeshes)}` : '',
    interventionMeshes.length > 0 ? `\n## MeSH Terms (Interventions)\n${meshList(interventionMeshes)}` : '',
    legacyArmsSections(protocol.armsInterventionsModule),
    legacyOutcomesSection('Primary Outcomes', protocol.outcomesModule?.primaryOutcomes),
    legacyOutcomesSection('Secondary Outcomes', protocol.outcomesModule?.secondaryOutcomes),
    legacyEligibilitySection(protocol.eligibilityModule),
    legacyOfficialsSection(protocol.contactsLocationsModule),
    locations.length > 0 ? `\n## Locations\n${locationList(locations)}` : '',
    legacyReferencesSection(protocol.referencesModule),
    data.hasResults
      ? `\n## Results\n\n✅ **Study results are available**\n`
      : `\n## Results\n\nℹ️ **No results posted yet**\n`,
    protocol.statusModule.expandedAccessInfo?.hasExpandedAccess
      ? `\n## Expanded Access\n\n✅ **Expanded access available**\n` : '',
    `\n---\n\n${studyLink(protocol.identificationModule.nctId)}`,
  ].join('');
}

function legacyStudyTypeLines(design: Protocol['designModule']): string {
  let content = '';
  if (design?.studyType) content += `**Study Type:** ${design.studyType}\n`;
  if (design?.phases && design.phases.length > 0) content += `**Phase:** ${design.phases.join(', ')}\n`;
  return content;
}

function legacyOverviewSection(protocol: Protocol): string {
  const sponsor = protocol.sponsorCollaboratorsModule;
  const status = protocol.statusModule;
  const dateLine = (label: string, value: Status['startDateStruct']) => value
    ? `**${label}:** ${formatDate(value.date)}${value.type ? ` (${value.type})` : ''}\n`
    : '';

  let content = `\n## Study Overview\n\n`;
  if (sponsor?.leadSponsor) {
    content += `**Lead Sponsor:** ${sponsor.leadSponsor.name} (${sponsor.leadSponsor.class})\n`;
  }
  if (sponsor?.collaborators && sponsor.collaborators.length > 0) {
    content += `**Collaborators:** ${sponsor.collaborators.map(c => `${c.name} (${c.class})`).join(', ')}\n`;
  }
  content += dateLine('Study Start', status.startDateStruct);
  content += dateLine('Primary Completion', status.primaryCompletionDateStruct);
  content += dateLine('Study Completion', status.completionDateStruct);
  return content + oversightLine(protocol.oversightModule);
}

function legacyDesignSection(design: Protocol['designModule']): string {
  if (!design?.designInfo && !design?.enrollmentInfo) return '';
  let content = `\n## Study Design\n${designInfoLines(design.designInfo)}`;
  if (design.enrollmentInfo) {
    const { count, type } = design.enrollmentInfo;
    content += `- **Enrollment:** ${count} participants${type ? ` (${type})` : ''}\n`;
  }
  return content;
}

function legacyArmsSections(arms: Protocol['armsInterventionsModule']): string {
  let content = '';
  if (arms?.armGroups && arms.armGroups.length > 0) {
    content += `\n## Study Arms\n`;
    arms.armGroups.forEach((arm, index) => {
      content += `\n### ${index + 1}. ${arm.label} (${formatEnumValue(arm.type)})\n`;
      if (arm.description) content += `${arm.description}\n`;
      if (arm.interventionNames && arm.interventionNames.length > 0) {
        content += `**Interventions:** ${arm.interventionNames.join(', ')}\n`;
      }
    });
  }
  if (arms?.interventions && arms.interventions.length > 0) {
    content += `\n## Interventions\n`;
    arms.interventions.forEach((intervention, index) => {
      content += `\n### ${index + 1}. ${intervention.name} (${formatEnumValue(intervention.type)})\n`;
      if (intervention.description) content += `${intervention.description}\n`;
      if (intervention.armGroupLabels && intervention.armGroupLabels.length > 0) {
        content += `**Assigned to:** ${intervention.armGroupLabels.join(', ')}\n`;
      }
    });
  }
  return content;
}

function legacyOutcomesSection(
  heading: string,
  outcomes: NonNullable<Protocol['outcomesModule']>['primaryOutcomes']
): string {
  if (!outcomes || outcomes.length === 0) return '';
  let content = `\n## ${heading}\n`;
  outcomes.forEach((outcome, index) => {
    content += `\n### ${index + 1}. ${outcome.measure}\n`;
    if (outcome.description) content += `${outcome.description}\n`;
    if (outcome.timeFrame) content += `**Time Frame:** ${outcome.timeFrame}\n`;
  });
  return content;
}

function legacyEligibilitySection(eligibility: Protocol['eligibilityModule']): string {
  if (!eligibility) return '';
  let content = `\n## Eligibility Criteria\n\n`;
  if (eligibility.eligibilityCriteria) content += `${eligibility.eligibilityCriteria}\n\n`;
  if (eligibility.sex) content += `**Sex:** ${formatEnumValue(eligibility.sex)}\n`;
  if (eligibility.minimumAge || eligibility.maximumAge) {
    content += `**Age Range:** ${[eligibility.minimumAge, eligibility.maximumAge].filter(Boolean).join(' to ')}\n`;
  }
  if (eligibility.stdAges && eligibility.stdAges.length > 0) {
    content += `**Age Groups:** ${eligibility.stdAges.map(age => formatEnumValue(age)).join(', ')}\n`;
  }
  if (eligibility.healthyVolunteers !== undefined) {
    content += `**Healthy Volunteers:** ${eligibility.healthyVolunteers ? 'Yes' : 'No'}\n`;
  }
  return content;
}

function legacyOfficialsSection(contacts: Protocol['contactsLocationsModule']): string {
  if (!contacts?.overallOfficials || contacts.overallOfficials.length === 0) return '';
  return `\n## Study Officials\n` + bulletList(contacts.overallOfficials.map(official =>
    `**${official.name}** (${formatEnumValue(official.role)})${official.affiliation ? ` - ${official.affiliation}` : ''}`));
}

function legacyReferencesSection(references: Protocol['referencesModule']): string {
  if (!references?.references || references.references.length === 0) return '';
  return `\n## References\n` + bulletList(references.references.map(ref =>
    `**${formatEnumValue(ref.type)}:** ${ref.citation}` +
    (ref.pmid ? ` [PMID: ${ref.pmid}](https://pubmed.ncbi.nlm.nih.gov/${ref.pmid}/)` : '')));
}
