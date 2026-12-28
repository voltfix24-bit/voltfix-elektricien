export function isUrgentLead(jobType: string, message?: string | null) {
  return /spoed|storing|urgent|emergency/i.test(`${jobType} ${message ?? ""}`);
}
