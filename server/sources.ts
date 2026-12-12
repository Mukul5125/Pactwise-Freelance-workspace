import type { Topic } from './training.js'
const act = 'https://www.indiacode.nic.in/bitstream/123456789/2187/2/A187209.pdf'
export type Evidence = {
  id: string
  topic: Topic
  quote: string
  label?: string
  url?: string
  terms?: string
}
export const sources: Evidence[] = [
  {
    id: 'L1',
    topic: 'payment',
    label: 'Indian Contract Act, 1872 · §37',
    url: act + '#page=21',
    terms: 'pay invoice balance performance due deposit obligation fees',
    quote:
      'Each party generally has to carry out its promises or offer to do so, subject to any lawful excuse. Check what each side promised and what triggers payment.',
  },
  {
    id: 'L2',
    topic: 'payment',
    label: 'Ministry of MSME · Delayed payments, p. 12',
    url: 'https://odr.msme.gov.in/assets/pdf/MSE_Scheme_on_ODR_for_Delayed_Payment_Guidelines.pdf#page=12',
    terms: 'msme mse late delayed overdue 45 days unpaid invoice small micro',
    quote:
      'Special timing rules may apply to qualifying micro and small suppliers. The written payment period is limited to 45 days from acceptance or deemed acceptance in covered transactions. Check eligibility, acceptance and any objections with a professional before relying on this.',
  },
  {
    id: 'L3',
    topic: 'ownership',
    label: 'Copyright Act, 1957 · §§18–19',
    url: 'https://www.copyright.gov.in/Copyright_Act_1957/chapter_iv.html',
    terms: 'own ownership ip portfolio files rights transfer license designs',
    quote:
      'A copyright assignment needs a signed writing from the assignor or their authorised agent. Check the work covered, rights, duration, territory and payment terms. Assignment and permission to use work can differ.',
  },
  {
    id: 'L4',
    topic: 'scope',
    label: 'Indian Contract Act, 1872 · §62',
    url: act + '#page=27',
    terms: 'extra work revisions deliverables amendments changes scope edits',
    quote:
      'When both parties agree to replace, cancel or change a contract, the original performance can change. Record the agreed deliverables, price and dates when revising a scope.',
  },
  {
    id: 'L5',
    topic: 'cancellation',
    label: 'Indian Contract Act, 1872 · §73',
    url: act + '#page=29',
    terms: 'terminate termination notice cancellation cancel exit losses damages',
    quote:
      'If there is a breach, compensation can depend on losses that arose in the ordinary course or were foreseeable to the parties. Remote losses are excluded. Ending a contract under an agreed exit clause need not be a breach.',
  },
  {
    id: 'L6',
    topic: 'liability',
    label: 'Indian Contract Act, 1872 · §74',
    url: act + '#page=31',
    terms: 'penalty damages charge late fee liability breach indemnity',
    quote:
      'A sum specified for breach does not automatically become payable in full. Section 74 addresses reasonable compensation within the stated limit, subject to exceptions. This alone cannot establish the scope of an indemnity.',
  },
]
