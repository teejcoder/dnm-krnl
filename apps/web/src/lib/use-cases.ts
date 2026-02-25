export interface UseCase {
  slug: string
  title: string
  description: string
  body: string
}

export const useCases: UseCase[] = [
  {
    slug: 'hipaa',
    title: 'HIPAA Compliance Monitoring',
    description: 'Track drift from HIPAA requirements across your infrastructure.',
    body: 'Healthcare organizations must maintain continuous HIPAA compliance. DriftMon monitors your policies against HIPAA baselines and alerts you when configurations change, helping you avoid costly violations.',
  },
  {
    slug: 'soc2',
    title: 'SOC 2 Drift Detection',
    description: 'Ensure your SOC 2 controls remain effective between audits.',
    body: 'SOC 2 compliance requires continuous monitoring of security controls. DriftMon automatically checks your configurations against SOC 2 baselines, detecting drift before your next audit.',
  },
  {
    slug: 'gdpr',
    title: 'GDPR Data Protection Monitoring',
    description: 'Monitor data handling policies for GDPR compliance drift.',
    body: 'GDPR requires organizations to maintain strict data protection standards. DriftMon helps track policy compliance across your data processing systems, ensuring ongoing adherence to regulation requirements.',
  },
  {
    slug: 'pci-dss',
    title: 'PCI-DSS Compliance Checks',
    description: 'Keep payment systems aligned with PCI-DSS standards.',
    body: 'Payment card industry compliance demands constant vigilance. DriftMon monitors your PCI-DSS policy baselines and flags any configuration changes that could put cardholder data at risk.',
  },
]
