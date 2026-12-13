'use strict';
// EC2 Instance Metadata Service Version 2 (IMDSv2) client.
const IMDS = 'http://169.254.169.254';
const TIMEOUT_MS = 2000;

let identity = null; // instance ID, AZ etc. never change while this process runs

async function getToken() {
  const res = await fetch(`${IMDS}/latest/api/token`, {
    method: 'PUT',
    headers: { 'X-aws-ec2-metadata-token-ttl-seconds': '300' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`IMDSv2 token request failed (${res.status})`);
  return res.text();
}

async function getValue(path, token) {
  const res = await fetch(`${IMDS}/latest/meta-data/${path}`, {
    headers: { 'X-aws-ec2-metadata-token': token },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`IMDS request for ${path} failed (${res.status})`);
  return res.text();
}

async function load() {
  const token = await getToken();
  const [instanceId, availabilityZone, region, hostname] = await Promise.all([
    getValue('instance-id', token),
    getValue('placement/availability-zone', token),
    getValue('placement/region', token),
    getValue('hostname', token),
  ]);
  return { instanceId, availabilityZone, region, hostname };
}

async function getIdentity() {
  if (!identity) identity = await load(); // a failure is not cached
  return identity;
}

module.exports = { getIdentity };
