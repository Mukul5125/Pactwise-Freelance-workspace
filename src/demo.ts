import { day, offset, type Contract, type Workspace } from './core'

export const example = `Payment is due within 60 days of invoice approval.
The client owns all copyright immediately upon creation.
The fee includes unlimited revisions until the client is satisfied.
The client may terminate without notice and without payment for work in progress.
The freelancer accepts unlimited liability for all losses.`

const standard = `Invoices are payable within 15 days of delivery.
Two rounds of revisions are included. Changes to the scope require a written agreement and a separate fee.
Copyright in final deliverables transfers after full payment.
Either party may cancel by giving 14 days of written notice. The client will pay for work completed up to cancellation.
Liability is capped at the fees paid under this agreement.`

export function demo(today = day()): Workspace {
  const month = (ago: number, n: number) => {
    const d = new Date(today.slice(0, 7) + '-01')
    d.setUTCMonth(d.getUTCMonth() - ago)
    d.setUTCDate(n)
    return d.toISOString().slice(0, 10) > today ? today : d.toISOString().slice(0, 10)
  }
  function entry(
    logo: number,
    client: string,
    title: string,
    ago: number,
    n: number,
    fee: number,
    due: number,
    receipts: number[][],
    text = standard,
  ): Contract {
    const created = month(ago, n)
    return {
      id: 'sample-' + logo,
      logo,
      client,
      title,
      created,
      text,
      value: fee,
      due: offset(today, due),
      receipts: receipts.map(([amount, m, d], i) => ({ id: 'payment-' + i, amount, date: month(m, d) })),
    }
  }
  return {
    name: 'Aarav Mehta',
    demo: true,
    items: [
      entry(0, 'Layers', 'Brand identity design', 1, 17, 75000, -7, [[30000, 1, 20]], example),
      entry(1, 'Orbit Studio', 'Website development', 0, 3, 120000, 12, [[60000, 0, 6]], standard),
      entry(
        2,
        'Sisyphus',
        'Product illustrations',
        0,
        2,
        45000,
        5,
        [],
        standard.replace('Two rounds of revisions', 'Unlimited revisions'),
      ),
      entry(3, 'Quotient', 'Design system audit', 0, 1, 40000, 2, [[40000, 0, 4]]),
      entry(
        4,
        'Capsule',
        'Mobile app redesign',
        1,
        1,
        55000,
        18,
        [
          [20000, 1, 3],
          [15000, 0, 7],
        ],
        standard.replace('15 days', '60 days'),
      ),
      entry(5, 'Focal Point', 'Launch campaign', 2, 6, 85000, 10, [
        [50000, 2, 9],
        [20000, 0, 9],
      ]),
      entry(6, 'Catalog', 'E-commerce build', 2, 2, 85000, 16, [
        [48000, 2, 15],
        [15000, 1, 12],
        [20000, 0, 10],
      ]),
      entry(
        7,
        'Luminous',
        'Photography direction',
        3,
        4,
        52000,
        -3,
        [
          [23000, 3, 12],
          [9000, 1, 16],
        ],
        standard.replace('after full payment', 'upon signing'),
      ),
      entry(8, 'Waves', 'Icon set', 3, 2, 40000, -10, [
        [30000, 3, 9],
        [10000, 1, 11],
      ]),
      entry(9, 'Mintleaf', 'Visual guidelines', 4, 3, 76000, -25, [
        [42000, 4, 18],
        [30000, 2, 23],
        [4000, 1, 6],
      ]),
      entry(10, 'Stackline', 'Content strategy', 4, 1, 50000, -40, [
        [40000, 4, 9],
        [10000, 2, 7],
      ]),
      entry(11, 'Sona', 'Webflow migration', 5, 2, 70000, -14, [
        [32000, 5, 8],
        [38000, 1, 23],
      ]),
    ],
  }
}
