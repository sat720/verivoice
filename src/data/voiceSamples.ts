export interface VoiceSamplePreset {
  id: string;
  label: string;
  shortTag: string;
  transcript: string;
}

export const VOICE_SAMPLE_PRESETS: VoiceSamplePreset[] = [
  {
    id: 'sample-en-correction',
    label: 'Sample 1: English Self-Correction',
    shortTag: 'English',
    transcript:
      'Uh visited flat 302 Sai Residency, met wife, sorry met husband Rajesh Kumar, he confirmed applicant stays here, rented house no wait own house staying for 6 years, neighbor Ramesh also confirmed, everything looks good positive.',
  },
  {
    id: 'sample-te-tenglish',
    label: 'Sample 2: Telugu / Tenglish',
    shortTag: 'Telugu / Tenglish',
    transcript:
      'Intiki vellanu, applicant ledu, mother ni kalisanu, sorry father Venkat Rao ni kalisanu, own house 8 years nunchi ikkade untunnaru, pakkinti vallu kuda confirm chesaru, antha correct ga undi.',
  },
  {
    id: 'sample-negative-office',
    label: 'Sample 3: Negative / Refer Case',
    shortTag: 'Negative / Locked',
    transcript:
      'Visited office address in Kukatpally, um shop was locked, actually watchman told they vacated 3 months back, phone also not reachable, address mismatch negative.',
  },
];
