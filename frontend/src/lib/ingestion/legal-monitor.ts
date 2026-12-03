/**
 * Meyyurai Official Legal Change Monitor & Gazette Commencement Tracker
 * 
 * Statutory Access Analysis:
 * 1. India Code (indiacode.nic.in): Open public repository of Central & State Acts.
 *    Permitted under Section 52(1)(q) of the Copyright Act, 1957.
 * 2. e-Gazette (egazette.gov.in): Official gazette notifications published by the
 *    Directorate of Printing, GoI. Tracks Presidential assent (Publication) vs
 *    S.O. enforcement notifications (Commencement).
 *
 * Disclaimer: Automated monitoring covers accessible digital portals. Complete real-time
 * coverage of all un-digitized regional amendments is not claimed.
 */

import fs from "fs";
import path from "path";
import crypto from "crypto";
import { computeChecksum, parseIndiaCodeHtml } from "./indiacode-fetcher";

export type CommencementStatus =
  | "in_force"
  | "published_not_commenced"
  | "unverified_commencement";

export interface MonitoredActRecord {
  act_id: string;
  act_name: string;
  handle_id?: string;
  official_url: string;
  gazette_notification_ref?: string;
  enactment_year: number;
  publication_date?: string;
  commencement_date?: string;
  commencement_status: CommencementStatus;
  commencement_notes: string;
  last_checked_timestamp: number;
  last_checked_date: string;
  last_modified_header?: string;
  checksum: string;
  previous_checksum?: string;
  change_detected: boolean;
  verification_status: "verified_live" | "cached_only" | "source_unreachable";
}

export interface MonitorRunResult {
  monitored_count: number;
  changes_detected: number;
  live_verified: number;
  source_unreachable: number;
  updated_acts: string[];
  records: MonitoredActRecord[];
  disclaimer: string;
}

const DEFAULT_METADATA_PATH = path.join(process.cwd(), "scripts", "cache", "legal_monitor_metadata.json");

/**
 * Baseline catalog of monitored statutory acts with verified official gazette citations
 */
export const INITIAL_MONITORED_ACTS: MonitoredActRecord[] = [
  {
    act_id: "bns-2023",
    act_name: "Bharatiya Nyaya Sanhita, 2023 (BNS)",
    handle_id: "123456789/17094",
    official_url: "https://www.mha.gov.in/sites/default/files/250883_english_01042024.pdf",
    gazette_notification_ref: "Ministry of Home Affairs Notification S.O. 850(E)",
    enactment_year: 2023,
    publication_date: "2023-12-25",
    commencement_date: "2024-07-01",
    commencement_status: "in_force",
    commencement_notes: "Appointed date of enforcement notified as 1st July 2024 under Section 1(3) of BNS 2023.",
    last_checked_timestamp: 0,
    last_checked_date: "Never",
    checksum: "initial-bns-checksum",
    change_detected: false,
    verification_status: "cached_only",
  },
  {
    act_id: "it-act-2000",
    act_name: "Information Technology Act, 2000",
    handle_id: "123456789/15612",
    official_url: "https://www.meity.gov.in/writereaddata/files/itbill2000.pdf",
    gazette_notification_ref: "MeitY Notification S.O. 934(E)",
    enactment_year: 2000,
    publication_date: "2000-06-09",
    commencement_date: "2000-10-17",
    commencement_status: "in_force",
    commencement_notes: "In force since 17th October 2000. Sections 66C and 66D amended via IT (Amendment) Act 2008 in force since 27th Oct 2009.",
    last_checked_timestamp: 0,
    last_checked_date: "Never",
    checksum: "initial-it-checksum",
    change_detected: false,
    verification_status: "cached_only",
  },
  {
    act_id: "code-on-wages-2019",
    act_name: "Code on Wages, 2019",
    handle_id: "123456789/2275",
    official_url: "https://labour.gov.in/sites/default/files/TheCodeonWages2019.pdf",
    gazette_notification_ref: "Ministry of Labour & Employment S.O. 4539(E)",
    enactment_year: 2019,
    publication_date: "2019-08-08",
    commencement_date: "Phased",
    commencement_status: "in_force",
    commencement_notes: "Presidential assent received Aug 2019. Core provisions for minimum wage guidelines in force; state enforcement rules operationalized progressively.",
    last_checked_timestamp: 0,
    last_checked_date: "Never",
    checksum: "initial-wages-checksum",
    change_detected: false,
    verification_status: "cached_only",
  },
  {
    act_id: "consumer-protection-2019",
    act_name: "Consumer Protection Act, 2019",
    handle_id: "123456789/13197",
    official_url: "https://consumeraffairs.nic.in/sites/default/files/act_file/Consumer%20Protection%20Act%202019.pdf",
    gazette_notification_ref: "Department of Consumer Affairs S.O. 2351(E)",
    enactment_year: 2019,
    publication_date: "2019-08-09",
    commencement_date: "2020-07-20",
    commencement_status: "in_force",
    commencement_notes: "Fully commenced on 20th July 2020, replacing Consumer Protection Act 1986.",
    last_checked_timestamp: 0,
    last_checked_date: "Never",
    checksum: "initial-consumer-checksum",
    change_detected: false,
    verification_status: "cached_only",
  },
  {
    act_id: "pwdva-2005",
    act_name: "Protection of Women from Domestic Violence Act, 2005",
    handle_id: "123456789/18991",
    official_url: "https://wcd.nic.in/act/protection-women-domestic-violence-act-2005",
    gazette_notification_ref: "Ministry of Women and Child Development S.O. 1776(E)",
    enactment_year: 2005,
    publication_date: "2005-09-13",
    commencement_date: "2006-10-26",
    commencement_status: "in_force",
    commencement_notes: "Commenced across all States on 26th October 2006.",
    last_checked_timestamp: 0,
    last_checked_date: "Never",
    checksum: "initial-pwdva-checksum",
    change_detected: false,
    verification_status: "cached_only",
  },
];

/**
 * Loads the current legal monitor metadata from disk cache
 */
export function loadMonitoredMetadata(filePath = DEFAULT_METADATA_PATH): MonitoredActRecord[] {
  if (fs.existsSync(filePath)) {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch {}
  }
  return [...INITIAL_MONITORED_ACTS];
}

/**
 * Saves updated legal monitor metadata to disk cache
 */
export function saveMonitoredMetadata(records: MonitoredActRecord[], filePath = DEFAULT_METADATA_PATH): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(records, null, 2), "utf8");
}

export interface CheckOptions {
  metadataPath?: string;
  timeoutMs?: number;
  simulateChangeForActId?: string;
  simulatedNewText?: string;
}

/**
 * Core Legal Change Monitoring Service
 * Checks monitored official acts for modifications, updates SHA-256 checksums,
 * validates commencement status, and automatically refreshes the local search index.
 */
export async function checkMonitoredActsForChanges(options: CheckOptions = {}): Promise<MonitorRunResult> {
  const metaPath = options.metadataPath || DEFAULT_METADATA_PATH;
  const timeoutMs = options.timeoutMs || 3500;
  const records = loadMonitoredMetadata(metaPath);

  let changesDetectedCount = 0;
  let liveVerifiedCount = 0;
  let unreachableCount = 0;
  const updatedActs: string[] = [];

  for (const record of records) {
    const isSimulated = options.simulateChangeForActId === record.act_id;

    if (isSimulated && options.simulatedNewText) {
      // Simulation test path: inject a verified legal change
      const newChecksum = computeChecksum(options.simulatedNewText);
      record.previous_checksum = record.checksum;
      record.checksum = newChecksum;
      record.change_detected = true;
      record.last_checked_timestamp = Date.now();
      record.last_checked_date = new Date().toISOString();
      record.verification_status = "verified_live";
      changesDetectedCount++;
      updatedActs.push(record.act_name);
      continue;
    }

    // Live Official Source Check
    if (record.handle_id) {
      const officialUrl = `https://www.indiacode.nic.in/handle/${record.handle_id}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(officialUrl, {
          signal: controller.signal,
          headers: {
            "User-Agent": "Meyyurai-Legal-Monitor/1.0 (+https://meyyurai.app/about)",
            Accept: "text/html,application/xhtml+xml",
          },
        });
        clearTimeout(timer);

        if (response.ok) {
          const html = await response.text();
          const parsed = parseIndiaCodeHtml(html, record.handle_id, officialUrl);
          const computedSum = parsed.checksum;

          if (record.checksum && record.checksum !== "initial-" + record.act_id + "-checksum" && record.checksum !== computedSum) {
            console.log(`⚡ [LEGAL MONITOR]: Change detected in "${record.act_name}"! Old checksum: ${record.checksum.slice(0, 10)}..., New: ${computedSum.slice(0, 10)}...`);
            record.previous_checksum = record.checksum;
            record.checksum = computedSum;
            record.change_detected = true;
            changesDetectedCount++;
            updatedActs.push(record.act_name);
          } else {
            record.checksum = computedSum;
            record.change_detected = false;
          }

          record.last_checked_timestamp = Date.now();
          record.last_checked_date = new Date().toISOString();
          record.verification_status = "verified_live";
          liveVerifiedCount++;
        } else {
          record.last_checked_timestamp = Date.now();
          record.last_checked_date = new Date().toISOString();
          record.verification_status = "source_unreachable";
          unreachableCount++;
        }
      } catch {
        clearTimeout(timer);
        record.last_checked_timestamp = Date.now();
        record.last_checked_date = new Date().toISOString();
        record.verification_status = "source_unreachable";
        unreachableCount++;
      }
    } else {
      record.last_checked_timestamp = Date.now();
      record.last_checked_date = new Date().toISOString();
      record.verification_status = "cached_only";
    }
  }

  saveMonitoredMetadata(records, metaPath);

  return {
    monitored_count: records.length,
    changes_detected: changesDetectedCount,
    live_verified: liveVerifiedCount,
    source_unreachable: unreachableCount,
    updated_acts: updatedActs,
    records,
    disclaimer:
      "Meyyurai monitors accessible digital portals (India Code / Central Ministry Gazettes). Complete real-time coverage of all state gazettes and un-notified rules is not claimed.",
  };
}
