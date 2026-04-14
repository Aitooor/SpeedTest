"use client";

import React, { useEffect, useState } from 'react';
import BestResultBanner from '../components/best-result-banner';
import ResultsHistory from '../components/results-history';
import Speedometer from '../components/speedometer';
import TestControls from '../components/test-controls';
import ToastNotification from '../components/toast-notification';
import { TestPhase } from '../components/test-controls';
import { fetchISP } from '../lib/isp';
import { clearStoredResults, getStoredResults, storeResult } from '../lib/storage';
import { BEST_RESULT_TOAST_EVENT, notifyBestResult } from '../lib/notifications';
import { getAutoTranslatedLabels, resolveTargetLanguage, UILanguagePack } from '../lib/i18n';
import { calculateNetworkHealth, getLatencyQualityTier, LatencyQualityProfile } from '../lib/network-analysis';
import { SpeedTestResult } from '../types';

const baseLabels = {
  speedIntelligence: 'Speed Intelligence',
  title: 'Accurate and comparative speed test',
  subtitle: 'Real-time ISP detection, local history, and alerts when you beat your best result.',
  detectedIsp: 'Detected ISP',
  currentDownload: 'Current download',
  currentUpload: 'Current upload',
  currentLatency: 'Current latency',
  currentJitter: 'Current jitter',
  currentPacketLoss: 'Current packet loss',
  bestDownload: 'Best download',
  bestUpload: 'Best upload',
  bestLatency: 'Best latency',
  bestJitter: 'Best jitter',
  bestPacketLoss: 'Lowest packet loss',
  testsSaved: 'Saved tests',
  detecting: 'Detecting...',
  liveMeter: 'Live Meter',
  download: 'Download',
  upload: 'Upload',
  latency: 'Latency',
  jitter: 'Jitter',
  packetLoss: 'Packet loss',
  latencyQuality: 'Latency quality',
  qualityProfile: 'Quality profile',
  profileGeneral: 'General use',
  profileGaming: 'Gaming',
  profileVideoCalls: 'Video calls',
  profileStreaming: 'Streaming',
  profileRemoteWork: 'Remote work',
  networkHealth: 'Network health',
  healthScore: 'Score',
  healthGrade: 'Grade',
  healthBreakdown: 'Breakdown',
  healthSpeed: 'Speed',
  healthStability: 'Stability',
  healthLoss: 'Loss',
  healthLatency: 'Latency',
  intelligenceSnapshot: 'Smart snapshot',
  profileLabel: 'Profile',
  liveBadge: 'Live',
  peakBadge: 'Peak',
  bestBadge: 'Best',
  localBadge: 'Local',
  profileGeneralBadge: 'General use',
  profileGamingBadge: 'Gaming',
  profileVideoCallsBadge: 'Video calls',
  profileStreamingBadge: 'Streaming',
  profileRemoteWorkBadge: 'Remote work',
  gradeLabel: 'Grade',
  scoreLabel: 'Score',
  meterFinal: 'Final',
  peakMix: 'Combined peak',
  peakMeta: 'Peak',
  bestMeta: 'Best',
  measuring: 'Measuring...',
  ready: 'Ready',
  activeMetric: 'Active',
  rangeLabel: 'Range',
  referenceLabel: 'Reference',
  readyToMeasure: 'Ready to measure',
  checkingLatency: 'Measuring latency and stability...',
  measuringDownload: 'Measuring download...',
  measuringUpload: 'Measuring upload...',
  finalizing: 'Finalizing result...',
  runningTest: 'Running test...',
  startTest: 'Start new test',
  cancelTest: 'Cancel test',
  restartTest: 'Restart test',
  cancelingTest: 'Canceling test...',
  restartingTest: 'Restarting test...',
  bestPerformance: 'Best performance',
  noRecords: 'No records yet',
  runFirstTest: 'Run your first test to save the baseline reference.',
  historicalRecord: 'Your best record',
  keepTrying: 'Keep testing to beat your record.',
  improvedBy: 'over your previous best result',
  localComparison: 'Local comparison',
  historyTitle: 'Results history',
  noResultsYet: 'No results yet.',
  newBestAlert: 'New best result',
  newBestToastTitle: 'New personal best',
  scaleUpTo: 'Scale up to',
  capabilityLabel: 'Detected capability',
  capabilityGigabit: '1 Gbps or more detected',
  capabilityNearGigabit: 'Close to 1 Gbps',
  capabilityStandard: 'Below 1 Gbps',
  capabilityConfirmed: 'Verified by real measurement',
  capabilityNearNote: 'It has not reached the confirmation threshold yet',
  capabilityStandardNote: 'No real evidence of a gigabit network yet.',
  capabilityInfoButton: 'Information about detected capability',
  capabilityInfoTitle: 'How it is calculated',
  capabilityInfoBody: 'We mark 1 Gbps or more when any real observed measurement reaches at least 900 Mbps. If the peak stays below that, we keep a conservative classification to avoid overstating network capacity.',
  qualityExcellent: 'Excellent',
  qualityGood: 'Good',
  qualityMedium: 'Medium',
  qualityHigh: 'High',
  qualityUnknown: 'No data',
  latestEntry: 'Latest',
  clearResults: 'Clear data',
  clearResultsHint: 'Removes locally stored history and best performance.',
  averageDownload: 'Average download',
  averageUpload: 'Average upload',
  averageLatency: 'Average latency',
  trendSummary: 'Overall trend',
  previousPage: 'Previous',
  nextPage: 'Next',
  pageLabel: 'Page',
  ofLabel: 'of',
  showingLabel: 'Showing',
  sortBy: 'Sort by',
  sortDownload: 'Download',
  sortUpload: 'Upload',
  sortLatency: 'Latency',
  bestOnPage: 'Best on page',
} as const;

type Labels = typeof baseLabels;

const HomePage = () => {
  const [isp, setIsp] = useState('');
  const [labels, setLabels] = useState<Labels>(baseLabels);
  const [currentResult, setCurrentResult] = useState({ downloadSpeed: 0, uploadSpeed: 0, latencyMs: 0, jitterMs: 0, packetLossPct: 0 });
  const [isTesting, setIsTesting] = useState(false);
  const [testPhase, setTestPhase] = useState<TestPhase>('idle');
  const [qualityProfile, setQualityProfile] = useState<LatencyQualityProfile>('general');
  const [resultsHistory, setResultsHistory] = useState<SpeedTestResult[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const bestDownload = resultsHistory.length > 0 ? Math.max(...resultsHistory.map((result) => result.downloadSpeed)) : null;
  const bestUpload = resultsHistory.length > 0 ? Math.max(...resultsHistory.map((result) => result.uploadSpeed)) : null;
  const bestLatency = resultsHistory.length > 0 ? Math.min(...resultsHistory.map((result) => result.latencyMs || Number.POSITIVE_INFINITY)) : null;
  const bestJitter = resultsHistory.length > 0 ? Math.min(...resultsHistory.map((result) => result.jitterMs || Number.POSITIVE_INFINITY)) : null;
  const bestPacketLoss = resultsHistory.length > 0 ? Math.min(...resultsHistory.map((result) => result.packetLossPct || Number.POSITIVE_INFINITY)) : null;

  useEffect(() => {
    const loadTranslations = async () => {
      try {
        const translated = await getAutoTranslatedLabels(baseLabels as unknown as UILanguagePack);
        setLabels({ ...baseLabels, ...translated.labels });
      } catch {
        setLabels(baseLabels);
      }
    };

    const fetchData = async () => {
      const ispData = await fetchISP();
      setIsp(ispData);

      const storedResults = getStoredResults();
      setResultsHistory(storedResults);

      await loadTranslations();
    };

    const handleLanguageChange = () => {
      void loadTranslations();
    };

    const handleBestResultToast = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string }>;
      const message = customEvent.detail?.message;
      if (!message) {
        return;
      }

      setToastMessage(message);
    };

    fetchData();

    window.addEventListener('languagePreferenceChanged', handleLanguageChange);
    window.addEventListener(BEST_RESULT_TOAST_EVENT, handleBestResultToast as EventListener);
    return () => {
      window.removeEventListener('languagePreferenceChanged', handleLanguageChange);
      window.removeEventListener(BEST_RESULT_TOAST_EVENT, handleBestResultToast as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setToastMessage(null);
    }, 4200);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [toastMessage]);

  const handleSpeedTestComplete = (result: { downloadSpeed: number; uploadSpeed: number; latencyMs: number; jitterMs: number; packetLossPct: number }) => {
    setIsTesting(false);
    setTestPhase('idle');
    setCurrentResult(result);

    const savedResult: SpeedTestResult = {
      downloadSpeed: result.downloadSpeed,
      uploadSpeed: result.uploadSpeed,
      latencyMs: result.latencyMs,
      jitterMs: result.jitterMs,
      packetLossPct: result.packetLossPct,
      isp: isp || 'Unknown ISP',
      timestamp: new Date().toISOString(),
    };

    storeResult(savedResult);
    const newResultsHistory = getStoredResults();
    setResultsHistory(newResultsHistory);

    const previousBestDownload = bestDownload ?? 0;
    const previousBestUpload = bestUpload ?? 0;
    const languageCode = resolveTargetLanguage();
    const languagePrefix = languageCode !== 'es' ? `[${languageCode.toUpperCase()}] ` : '';
    if (result.downloadSpeed > previousBestDownload || result.uploadSpeed > previousBestUpload) {
      notifyBestResult(
        `${languagePrefix}${labels.newBestAlert}: ${labels.download} ${result.downloadSpeed.toFixed(2)} Mbps | ${labels.upload} ${result.uploadSpeed.toFixed(2)} Mbps`,
      );
    }
  };

  const testsCount = resultsHistory.length;
  const downloadImprovement =
    bestDownload && currentResult.downloadSpeed > 0
      ? ((currentResult.downloadSpeed - bestDownload) / bestDownload) * 100
      : null;
  const uploadImprovement =
    bestUpload && currentResult.uploadSpeed > 0 ? ((currentResult.uploadSpeed - bestUpload) / bestUpload) * 100 : null;

  const handleClearResults = () => {
    clearStoredResults();
    setResultsHistory([]);
    setCurrentResult({ downloadSpeed: 0, uploadSpeed: 0, latencyMs: 0, jitterMs: 0, packetLossPct: 0 });
    setTestPhase('idle');
    setIsTesting(false);
  };

  const latencyQualityTier = getLatencyQualityTier(currentResult.latencyMs, qualityProfile);
  const latencyQualityLabel = {
    excellent: labels.qualityExcellent,
    good: labels.qualityGood,
    medium: labels.qualityMedium,
    high: labels.qualityHigh,
    unknown: labels.qualityUnknown,
  }[latencyQualityTier];
  const qualityProfileLabel = {
    general: labels.profileGeneralBadge,
    gaming: labels.profileGamingBadge,
    'video-calls': labels.profileVideoCallsBadge,
    streaming: labels.profileStreamingBadge,
    'remote-work': labels.profileRemoteWorkBadge,
  }[qualityProfile];
  const health = calculateNetworkHealth({
    downloadSpeed: currentResult.downloadSpeed,
    uploadSpeed: currentResult.uploadSpeed,
    latencyMs: currentResult.latencyMs,
    jitterMs: currentResult.jitterMs,
    packetLossPct: currentResult.packetLossPct,
    profile: qualityProfile,
  });

  return (
    <div className="page-shell">
      {toastMessage ? (
        <ToastNotification
          title={labels.newBestToastTitle}
          message={toastMessage}
          onClose={() => setToastMessage(null)}
        />
      ) : null}

      <section className="dashboard-grid">
        <article className="panel reveal-up delay-1">
          <Speedometer
            downloadSpeed={currentResult.downloadSpeed}
            uploadSpeed={currentResult.uploadSpeed}
            latencyMs={currentResult.latencyMs}
            jitterMs={currentResult.jitterMs}
            packetLossPct={currentResult.packetLossPct}
            qualityProfile={qualityProfile}
            bestDownloadSpeed={bestDownload}
            bestUploadSpeed={bestUpload}
            isTesting={isTesting}
            activePhase={testPhase}
            controls={(
              <TestControls
                onTestComplete={handleSpeedTestComplete}
                onSpeedUpdate={setCurrentResult}
                onTestingChange={setIsTesting}
                onPhaseChange={setTestPhase}
                labels={{
                  readyToMeasure: labels.readyToMeasure,
                  checkingLatency: labels.checkingLatency,
                  measuringDownload: labels.measuringDownload,
                  measuringUpload: labels.measuringUpload,
                  finalizing: labels.finalizing,
                  runningTest: labels.runningTest,
                  startTest: labels.startTest,
                  cancelTest: labels.cancelTest,
                  restartTest: labels.restartTest,
                  cancelingTest: labels.cancelingTest,
                  restartingTest: labels.restartingTest,
                }}
              />
            )}
            labels={{
              liveMeter: labels.liveMeter,
              download: labels.download,
              upload: labels.upload,
              latency: labels.latency,
              jitter: labels.jitter,
              packetLoss: labels.packetLoss,
              latencyQuality: labels.latencyQuality,
              measuring: labels.measuring,
              ready: labels.ready,
              scaleUpTo: labels.scaleUpTo,
              activeMetric: labels.activeMetric,
              rangeLabel: labels.rangeLabel,
              referenceLabel: labels.referenceLabel,
              capabilityLabel: labels.capabilityLabel,
              capabilityGigabit: labels.capabilityGigabit,
              capabilityNearGigabit: labels.capabilityNearGigabit,
              capabilityStandard: labels.capabilityStandard,
              capabilityConfirmed: labels.capabilityConfirmed,
              capabilityNearNote: labels.capabilityNearNote,
              capabilityStandardNote: labels.capabilityStandardNote,
              capabilityInfoButton: labels.capabilityInfoButton,
              capabilityInfoTitle: labels.capabilityInfoTitle,
              capabilityInfoBody: labels.capabilityInfoBody,
              qualityExcellent: labels.qualityExcellent,
              qualityGood: labels.qualityGood,
              qualityMedium: labels.qualityMedium,
              qualityHigh: labels.qualityHigh,
              qualityUnknown: labels.qualityUnknown,
              meterFinal: labels.meterFinal,
            }}
          />
        </article>
        <aside className="panel reveal-up delay-2">
          <BestResultBanner
            bestDownload={bestDownload}
            bestUpload={bestUpload}
            bestLatency={bestLatency !== null && Number.isFinite(bestLatency) ? bestLatency : null}
            bestJitter={bestJitter !== null && Number.isFinite(bestJitter) ? bestJitter : null}
            bestPacketLoss={bestPacketLoss !== null && Number.isFinite(bestPacketLoss) ? bestPacketLoss : null}
            downloadImprovement={downloadImprovement}
            uploadImprovement={uploadImprovement}
            labels={{
              bestPerformance: labels.bestPerformance,
              noRecords: labels.noRecords,
              runFirstTest: labels.runFirstTest,
              historicalRecord: labels.historicalRecord,
              download: labels.download,
              upload: labels.upload,
              latency: labels.latency,
              jitter: labels.jitter,
              packetLoss: labels.packetLoss,
              peakMix: labels.peakMix,
              peakMeta: labels.peakMeta,
              bestMeta: labels.bestMeta,
              keepTrying: labels.keepTrying,
              improvedBy: labels.improvedBy,
            }}
          />
        </aside>
      </section>

      <section className="hero-card reveal-up delay-3">
        <div className="hero-top">
          <div className="hero-copy-block">
            <div>
              <p className="eyebrow">{labels.speedIntelligence}</p>
              <h1 className="hero-title">{labels.title}</h1>
              <p className="hero-subtitle">
                {labels.subtitle}
              </p>
            </div>
            <div className="hero-insight-strip">
              <div className="isp-pill">{labels.detectedIsp}: {isp || labels.detecting}</div>
              <div className="hero-mini-pill">{labels.testsSaved}: {testsCount}</div>
              <label className="hero-profile-control">
                <span>{labels.qualityProfile}</span>
                <select
                  value={qualityProfile}
                  onChange={(event) => setQualityProfile(event.target.value as LatencyQualityProfile)}
                >
                  <option value="general">{labels.profileGeneral}</option>
                  <option value="gaming">{labels.profileGaming}</option>
                  <option value="video-calls">{labels.profileVideoCalls}</option>
                  <option value="streaming">{labels.profileStreaming}</option>
                  <option value="remote-work">{labels.profileRemoteWork}</option>
                </select>
              </label>
            </div>
            <div className="intelligence-summary-grid">
              <div className="intelligence-summary-card intelligence-summary-card-primary">
                <span className="intelligence-summary-label">{labels.intelligenceSnapshot}</span>
                <strong className="intelligence-summary-value">{health.score.toFixed(0)}/100</strong>
                <span className="intelligence-summary-meta">{labels.gradeLabel}: {health.grade}</span>
              </div>
              <div className={`intelligence-summary-card intelligence-summary-card-quality latency-quality-${latencyQualityTier}`}>
                <span className="intelligence-summary-label">{labels.latencyQuality}</span>
                <strong className="intelligence-summary-value">{latencyQualityLabel}</strong>
                <span className="intelligence-summary-meta">{labels.profileLabel}: {qualityProfileLabel}</span>
              </div>
              <div className="intelligence-summary-card intelligence-summary-card-breakdown">
                <span className="intelligence-summary-label">{labels.healthBreakdown}</span>
                <strong className="intelligence-summary-value">{labels.healthLatency} {health.breakdown.latency.toFixed(0)}</strong>
                <span className="intelligence-summary-meta">{labels.healthStability} {health.breakdown.jitter.toFixed(0)} · {labels.healthLoss} {health.breakdown.packetLoss.toFixed(0)}</span>
              </div>
            </div>
          </div>
          <aside className="hero-focus-panel">
            <p className="hero-focus-kicker">{labels.bestPerformance}</p>
            <div className="hero-focus-metric hero-focus-metric-download">
              <span className="hero-focus-label">{labels.bestDownload}</span>
              <strong className="hero-focus-value">{bestDownload !== null ? `${bestDownload.toFixed(2)} Mbps` : '--'}</strong>
            </div>
            <div className="hero-focus-metric hero-focus-metric-upload">
              <span className="hero-focus-label">{labels.bestUpload}</span>
              <strong className="hero-focus-value">{bestUpload !== null ? `${bestUpload.toFixed(2)} Mbps` : '--'}</strong>
            </div>
            <div className="hero-focus-metric hero-focus-metric-latency-quality">
              <span className="hero-focus-label">{labels.latencyQuality}</span>
              <strong className="hero-focus-value">{latencyQualityLabel}</strong>
            </div>
          </aside>
        </div>
        <div className="hero-stats-sections">
          <section className="hero-stats-group">
            <div className="hero-stats-group-head">
              <span className="hero-stats-group-badge">{labels.liveBadge}</span>
            </div>
            <div className="stats-grid hero-stats-grid hero-stats-grid-primary">
              <div className="stat-card stat-card-current">
                <div className="stat-head">
                  <p className="stat-label">{labels.currentDownload}</p>
                  <span className="stat-badge">{labels.liveBadge}</span>
                </div>
                <p className="stat-value">{currentResult.downloadSpeed.toFixed(2)} Mbps</p>
              </div>
              <div className="stat-card stat-card-current">
                <div className="stat-head">
                  <p className="stat-label">{labels.currentUpload}</p>
                  <span className="stat-badge">{labels.liveBadge}</span>
                </div>
                <p className="stat-value">{currentResult.uploadSpeed.toFixed(2)} Mbps</p>
              </div>
              <div className="stat-card stat-card-latency">
                <div className="stat-head">
                  <p className="stat-label">{labels.currentLatency}</p>
                  <span className={`stat-badge quality-badge latency-quality-${latencyQualityTier}`}>{latencyQualityLabel}</span>
                </div>
                <p className="stat-value">{currentResult.latencyMs.toFixed(1)} ms</p>
              </div>
              <div className="stat-card stat-card-jitter">
                <div className="stat-head">
                  <p className="stat-label">{labels.currentJitter}</p>
                  <span className="stat-badge neutral">ms</span>
                </div>
                <p className="stat-value">{currentResult.jitterMs.toFixed(1)} ms</p>
              </div>
              <div className="stat-card stat-card-packet-loss">
                <div className="stat-head">
                  <p className="stat-label">{labels.currentPacketLoss}</p>
                  <span className="stat-badge neutral">%</span>
                </div>
                <p className="stat-value">{currentResult.packetLossPct.toFixed(1)} %</p>
              </div>
            </div>
          </section>
          <section className="hero-stats-group hero-stats-group-secondary">
            <div className="hero-stats-group-head">
              <span className="hero-stats-group-badge hero-stats-group-badge-secondary">{labels.bestBadge}</span>
            </div>
            <div className="stats-grid hero-stats-grid hero-stats-grid-secondary">
              <div className="stat-card stat-card-best">
                <div className="stat-head">
                  <p className="stat-label">{labels.bestDownload}</p>
                  <span className="stat-badge accent">{labels.peakBadge}</span>
                </div>
                <p className="stat-value">{bestDownload !== null ? `${bestDownload.toFixed(2)} Mbps` : '--'}</p>
              </div>
              <div className="stat-card stat-card-best">
                <div className="stat-head">
                  <p className="stat-label">{labels.bestUpload}</p>
                  <span className="stat-badge accent">{labels.peakBadge}</span>
                </div>
                <p className="stat-value">{bestUpload !== null ? `${bestUpload.toFixed(2)} Mbps` : '--'}</p>
              </div>
              <div className="stat-card stat-card-latency-best">
                <div className="stat-head">
                  <p className="stat-label">{labels.bestLatency}</p>
                  <span className="stat-badge neutral">{labels.bestBadge}</span>
                </div>
                <p className="stat-value">{bestLatency !== null && Number.isFinite(bestLatency) ? `${bestLatency.toFixed(1)} ms` : '--'}</p>
              </div>
              <div className="stat-card stat-card-jitter-best">
                <div className="stat-head">
                  <p className="stat-label">{labels.bestJitter}</p>
                  <span className="stat-badge neutral">{labels.bestBadge}</span>
                </div>
                <p className="stat-value">{bestJitter !== null && Number.isFinite(bestJitter) ? `${bestJitter.toFixed(1)} ms` : '--'}</p>
              </div>
              <div className="stat-card stat-card-packet-loss-best">
                <div className="stat-head">
                  <p className="stat-label">{labels.bestPacketLoss}</p>
                  <span className="stat-badge neutral">{labels.bestBadge}</span>
                </div>
                <p className="stat-value">{bestPacketLoss !== null && Number.isFinite(bestPacketLoss) ? `${bestPacketLoss.toFixed(1)} %` : '--'}</p>
              </div>
              <div className="stat-card stat-card-health">
                <div className="stat-head">
                  <p className="stat-label">{labels.networkHealth}</p>
                  <span className="stat-badge accent">{qualityProfileLabel}</span>
                </div>
                <p className="stat-value">{health.score.toFixed(1)}/100</p>
                <p className="stat-subvalue">{labels.gradeLabel}: {health.grade}</p>
                <p className="stat-microcopy">
                  {labels.scoreLabel} {health.score.toFixed(1)} · {labels.healthBreakdown}: {labels.healthSpeed} {health.breakdown.speed.toFixed(0)} · {labels.healthStability} {health.breakdown.jitter.toFixed(0)} · {labels.healthLoss} {health.breakdown.packetLoss.toFixed(0)}
                </p>
              </div>
              <div className="stat-card stat-card-count">
                <div className="stat-head">
                  <p className="stat-label">{labels.testsSaved}</p>
                  <span className="stat-badge neutral">{labels.localBadge}</span>
                </div>
                <p className="stat-value">{testsCount}</p>
              </div>
            </div>
          </section>
        </div>
      </section>

      <section className="panel reveal-up delay-3">
        <ResultsHistory
          results={resultsHistory}
          onClearResults={handleClearResults}
          labels={{
            localComparison: labels.localComparison,
            historyTitle: labels.historyTitle,
            noResultsYet: labels.noResultsYet,
            download: labels.download,
            upload: labels.upload,
            latency: labels.latency,
            jitter: labels.jitter,
            packetLoss: labels.packetLoss,
            clearResults: labels.clearResults,
            testsSaved: labels.testsSaved,
            bestDownload: labels.bestDownload,
            bestUpload: labels.bestUpload,
            bestLatency: labels.bestLatency,
            bestJitter: labels.bestJitter,
            bestPacketLoss: labels.bestPacketLoss,
            latestEntry: labels.latestEntry,
            averageDownload: labels.averageDownload,
            averageUpload: labels.averageUpload,
            averageLatency: labels.averageLatency,
            trendSummary: labels.trendSummary,
            previousPage: labels.previousPage,
            nextPage: labels.nextPage,
            pageLabel: labels.pageLabel,
            ofLabel: labels.ofLabel,
            showingLabel: labels.showingLabel,
            sortBy: labels.sortBy,
            sortDownload: labels.sortDownload,
            sortUpload: labels.sortUpload,
            sortLatency: labels.sortLatency,
            bestOnPage: labels.bestOnPage,
          }}
        />
      </section>
    </div>
  );
};

export default HomePage;