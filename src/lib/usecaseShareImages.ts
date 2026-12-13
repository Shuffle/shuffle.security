/**
 * 1200x630 share image per usecase id, as a site-relative CDN path.
 * Rendered by scripts/usecase-share-images.py; the upload pointers live in
 * src/assets/usecase-share. A usecase missing here falls back to the site image.
 */
export const USECASE_SHARE_IMAGES: Record<string, string> = {
  asset_management_case_management_vuln_1: '/__l5e/assets-v1/dd42f514-ac90-472e-9fee-01a579b9f008/asset_management_case_management_vuln_1.png',
  case_management_agent_ai_incident_handling_1: '/__l5e/assets-v1/b35a0799-7b30-4c01-a17b-961b9e9d6882/case_management_agent_ai_incident_handling_1.png',
  case_management_asset_management_monitors_1: '/__l5e/assets-v1/e6eae589-9b2e-41b4-8d12-ed1700a4ff2d/case_management_asset_management_monitors_1.png',
  case_management_assign_escalate_1: '/__l5e/assets-v1/cb549b53-523d-4515-bfe6-1e785da4a9b1/case_management_assign_escalate_1.png',
  case_management_cases_forward_1: '/__l5e/assets-v1/faabee0b-377b-4283-9728-6de6868eb127/case_management_cases_forward_1.png',
  case_management_communication_1: '/__l5e/assets-v1/be972848-b049-4fb5-b388-c00d356cf3b5/case_management_communication_1.png',
  case_management_incident_routing_1: '/__l5e/assets-v1/2236725d-1f11-4e20-8b72-2c11d7996a4a/case_management_incident_routing_1.png',
  case_management_schedules_notifications_1: '/__l5e/assets-v1/dace23bf-d9ec-494f-acec-eb0a65d39c77/case_management_schedules_notifications_1.png',
  edr_case_management_1: '/__l5e/assets-v1/a9c776ce-eafd-4c12-b8a3-08fc19240f56/edr_case_management_1.png',
  email_case_management_1: '/__l5e/assets-v1/4bbf0784-5f34-4254-9bb0-301b66769830/email_case_management_1.png',
  siem_case_management_1: '/__l5e/assets-v1/da0ad048-5452-4fe6-aa35-1f454c1dfb0a/siem_case_management_1.png',
  threat_intel_case_management_1: '/__l5e/assets-v1/439222d2-ec13-42dc-956c-435ba5ea54e0/threat_intel_case_management_1.png',
  threat_intel_ingest_1: '/__l5e/assets-v1/f794297b-8b05-493c-a5b0-9ea3a89353f8/threat_intel_ingest_1.png',
  vulnerability_ingestion_1: '/__l5e/assets-v1/576d132d-5d0b-44a6-850e-f0b7f044e320/vulnerability_ingestion_1.png',
};
