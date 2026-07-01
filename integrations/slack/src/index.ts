/**
 * Slack webhook notifications for scan completion
 */

export async function notifySlack(options: {
  webhookUrl: string;
  scanId: string;
  projectName: string;
  findingCount: number;
  overallScore: number;
  criticalCount: number;
}): Promise<void> {
  const color = options.criticalCount > 0 ? "#ef4444" : options.overallScore >= 80 ? "#22c55e" : "#eab308";

  await fetch(options.webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      attachments: [
        {
          color,
          title: `Security Assessment Complete — ${options.projectName}`,
          fields: [
            { title: "Score", value: `${options.overallScore}/100`, short: true },
            { title: "Findings", value: String(options.findingCount), short: true },
            { title: "Critical", value: String(options.criticalCount), short: true },
            { title: "Scan ID", value: options.scanId, short: false },
          ],
          footer: "Sentinel Audit — Authorized defensive assessment",
        },
      ],
    }),
  });
}
