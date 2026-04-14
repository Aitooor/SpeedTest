import React, { useEffect, useState } from 'react';
import { TestPhase } from './test-controls';
import { analyzeNetworkCapability, getLatencyQualityTier, LatencyQualityProfile } from '../lib/network-analysis';

interface SpeedometerProps {
    downloadSpeed: number;
    uploadSpeed: number;
    latencyMs: number;
    jitterMs: number;
    packetLossPct: number;
    qualityProfile: LatencyQualityProfile;
    bestDownloadSpeed: number | null;
    bestUploadSpeed: number | null;
    isTesting: boolean;
    activePhase: TestPhase;
    controls?: React.ReactNode;
    labels: {
        liveMeter: string;
        download: string;
        upload: string;
        latency: string;
        jitter: string;
        packetLoss: string;
        latencyQuality: string;
        measuring: string;
        ready: string;
        scaleUpTo: string;
        activeMetric: string;
        rangeLabel: string;
        referenceLabel: string;
        capabilityLabel: string;
        capabilityGigabit: string;
        capabilityNearGigabit: string;
        capabilityStandard: string;
        capabilityConfirmed: string;
        capabilityNearNote: string;
        capabilityStandardNote: string;
        capabilityInfoButton: string;
        capabilityInfoTitle: string;
        capabilityInfoBody: string;
        qualityExcellent: string;
        qualityGood: string;
        qualityMedium: string;
        qualityHigh: string;
        qualityUnknown: string;
        meterFinal: string;
    };
}

type GaugeProps = {
    title: string;
    speed: number;
    isTesting: boolean;
    stateLabel: string;
    scaleUnitLabel: string;
    scaleHint: string;
    comparisonLabel: string;
    comparisonValue: string;
    activeMetricLabel: string;
    rangeLabel: string;
    referenceLabel: string;
};

const START_ANGLE = -130;
const END_ANGLE = 130;

function polarToCartesian(centerX: number, centerY: number, radius: number, angleInDegrees: number) {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;

    const round = (value: number) => Number(value.toFixed(4));

    return {
        x: round(centerX + radius * Math.cos(angleInRadians)),
        y: round(centerY + radius * Math.sin(angleInRadians)),
    };
}

function describeArc(centerX: number, centerY: number, radius: number, startAngle: number, endAngle: number) {
    const start = polarToCartesian(centerX, centerY, radius, startAngle);
    const end = polarToCartesian(centerX, centerY, radius, endAngle);
    const largeArcFlag = Math.abs(endAngle - startAngle) <= 180 ? '0' : '1';

    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

const Gauge: React.FC<GaugeProps> = ({
    title,
    speed,
    isTesting,
    stateLabel,
    scaleUnitLabel,
    scaleHint,
    comparisonLabel,
    comparisonValue,
    activeMetricLabel,
    rangeLabel,
    referenceLabel,
}) => {
    const [currentSpeed, setCurrentSpeed] = useState(0);
    const maxSpeed = currentSpeed > 1000 ? 10000 : 1000;
    const radius = 88;
    const clamped = Math.min(Math.max(currentSpeed, 0), maxSpeed);
    const progress = clamped / Math.max(maxSpeed, 1);
    const strokeOffset = 100 * (1 - progress);
    const hue = 205 - progress * 185;
    const gaugeColor = `hsl(${hue} 88% 54%)`;
    const gaugeColorStrong = `hsl(${hue} 92% 45%)`;
    const gaugeGlow = `0 0 14px hsla(${hue}, 90%, 55%, 0.55)`;
    const gaugePanelStyle = {
        '--gauge-color': gaugeColor,
        '--gauge-color-strong': gaugeColorStrong,
        '--gauge-glow': gaugeGlow,
    } as React.CSSProperties;
    const arcPath = describeArc(110, 110, radius, START_ANGLE, END_ANGLE);

    useEffect(() => {
        let animationFrame = 0;

        const animate = () => {
            setCurrentSpeed((previous) => {
                const delta = speed - previous;

                if (Math.abs(delta) < 0.08) {
                    return speed;
                }

                return previous + delta * 0.14;
            });

            animationFrame = window.requestAnimationFrame(animate);
        };

        animationFrame = window.requestAnimationFrame(animate);

        return () => window.cancelAnimationFrame(animationFrame);
    }, [speed]);

    const ringClass = isTesting ? 'meter-ring testing' : 'meter-ring';

    return (
        <div className="gauge-item">
            <div className="gauge-head">
                <div className="gauge-head-copy">
                    <p className="gauge-kicker">{activeMetricLabel}</p>
                    <p className="gauge-title">{title}</p>
                </div>
                <span className="gauge-scale-chip">{scaleHint} {scaleUnitLabel}</span>
            </div>
            <div className="speedometer gauge-panel" style={gaugePanelStyle}>
                <div className="gauge-shell" aria-hidden="true">
                    <span className="gauge-shell-ring gauge-shell-ring-outer" />
                    <span className="gauge-shell-ring gauge-shell-ring-inner" />
                </div>
                <svg className="meter-svg" viewBox="0 0 220 220" aria-hidden="true">
                    <path className="meter-track" d={arcPath} pathLength={100} />
                    <path
                        className={ringClass}
                        d={arcPath}
                        pathLength={100}
                        style={{ strokeDasharray: 100, strokeDashoffset: strokeOffset }}
                    />
                </svg>
                <div className="meter-content">
                    <span className="meter-phase-badge">{title}</span>
                    <p className="meter-speed">{currentSpeed.toFixed(2)}</p>
                    <p className="meter-unit">Mbps</p>
                    <p className="meter-state">{stateLabel}</p>
                </div>
                <div className="meter-footer">
                    <div className="meter-summary-card meter-summary-card-primary">
                        <span className="meter-summary-label">{rangeLabel}</span>
                        <strong className="meter-summary-value">{scaleHint}</strong>
                    </div>
                    <div className="meter-summary-card">
                        <span className="meter-summary-label">{referenceLabel}</span>
                        <strong className="meter-summary-value">{comparisonLabel}: {comparisonValue}</strong>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Speedometer: React.FC<SpeedometerProps> = ({
    downloadSpeed,
    uploadSpeed,
    latencyMs,
    jitterMs,
    packetLossPct,
    qualityProfile,
    bestDownloadSpeed,
    bestUploadSpeed,
    isTesting,
    activePhase,
    controls,
    labels,
}) => {
    const [isCapabilityInfoOpen, setIsCapabilityInfoOpen] = useState(false);
    const stateLabel = isTesting ? labels.measuring : labels.ready;
    const showUpload = activePhase === 'upload';
    const gaugeTitle = showUpload ? labels.upload : labels.download;
    const activeSpeed = showUpload ? uploadSpeed : downloadSpeed;
    const inactiveLabel = showUpload ? labels.download : labels.upload;
    const inactiveSpeed = showUpload ? downloadSpeed : uploadSpeed;
    const capability = analyzeNetworkCapability({
        downloadSpeed,
        uploadSpeed,
        bestDownloadSpeed,
        bestUploadSpeed,
    });
    const observedPeak = capability.observedPeakMbps;
    const hasGigabitEvidence = capability.supportsGigabit;
    const hasNearGigabitEvidence = capability.isNearGigabit;
    const scaleMax = hasGigabitEvidence || activeSpeed > 850 ? 10000 : capability.scaleMaxMbps;
    const scaleHint = `${labels.scaleUpTo} ${scaleMax >= 10000 ? '10 Gbps' : '1 Gbps'}`;
    const capabilityTitle = hasGigabitEvidence
        ? labels.capabilityGigabit
        : hasNearGigabitEvidence
            ? labels.capabilityNearGigabit
            : labels.capabilityStandard;
    const capabilityNote = hasGigabitEvidence
        ? `${labels.capabilityConfirmed}: ${observedPeak.toFixed(2)} Mbps`
        : hasNearGigabitEvidence
            ? `${labels.capabilityNearNote}: ${observedPeak.toFixed(2)} Mbps`
            : labels.capabilityStandardNote;
    const showCompletedResults = !isTesting && activePhase === 'idle' && (downloadSpeed > 0 || uploadSpeed > 0);
    const latencyQualityTier = getLatencyQualityTier(latencyMs, qualityProfile);
    const latencyQualityMap = {
        excellent: labels.qualityExcellent,
        good: labels.qualityGood,
        medium: labels.qualityMedium,
        high: labels.qualityHigh,
        unknown: labels.qualityUnknown,
    } as const;
    const latencyQualityLabel = latencyQualityMap[latencyQualityTier];
    const phaseSteps = [
        { key: 'warmup', label: labels.latency },
        { key: 'download', label: labels.download },
        { key: 'upload', label: labels.upload },
        { key: 'finalizing', label: labels.meterFinal },
    ] as const;
    const currentPhase = isTesting ? activePhase : 'finalizing';

    return (
        <div className="speedometer-card">
            <p className="eyebrow">{labels.liveMeter}</p>
            <div className="meter-phase-rail" aria-hidden="true">
                {phaseSteps.map((step, index) => {
                    const isActive = step.key === currentPhase;
                    const isPassed =
                        currentPhase === 'finalizing'
                            ? true
                            : currentPhase === 'upload'
                                ? step.key === 'warmup' || step.key === 'download' || step.key === 'upload'
                                : currentPhase === 'download'
                                    ? step.key === 'warmup' || step.key === 'download'
                                    : currentPhase === 'warmup'
                                        ? step.key === 'warmup'
                                        : step.key === 'finalizing';

                    return (
                        <div
                            className={`meter-phase-step${isActive ? ' is-active' : ''}${isPassed ? ' is-passed' : ''}`}
                            key={`${step.key}-${index}`}
                        >
                            <span className="meter-phase-dot" />
                            <span className="meter-phase-text">{step.label}</span>
                        </div>
                    );
                })}
            </div>
            {controls ? <div className="live-meter-controls-slot">{controls}</div> : null}
            {showCompletedResults ? (
                <div className="completed-results-panel">
                    <div className="completed-results-head">
                        <span className="completed-results-badge">{labels.meterFinal}</span>
                        <span className={`latency-quality-badge latency-quality-${latencyQualityTier}`}>{latencyQualityLabel}</span>
                    </div>
                    <div className="completed-results-grid">
                        <article className="completed-result-card completed-result-card-download">
                            <span className="completed-result-label">{labels.download}</span>
                            <strong className="completed-result-value">{downloadSpeed.toFixed(2)}</strong>
                            <span className="completed-result-unit">Mbps</span>
                        </article>
                        <article className="completed-result-card completed-result-card-upload">
                            <span className="completed-result-label">{labels.upload}</span>
                            <strong className="completed-result-value">{uploadSpeed.toFixed(2)}</strong>
                            <span className="completed-result-unit">Mbps</span>
                        </article>
                        <article className="completed-result-card completed-result-card-latency">
                            <span className="completed-result-label">{labels.latency}</span>
                            <strong className="completed-result-value">{latencyMs.toFixed(1)}</strong>
                            <span className="completed-result-unit">ms</span>
                        </article>
                        <article className="completed-result-card completed-result-card-jitter">
                            <span className="completed-result-label">{labels.jitter}</span>
                            <strong className="completed-result-value">{jitterMs.toFixed(1)}</strong>
                            <span className="completed-result-unit">ms</span>
                        </article>
                        <article className="completed-result-card completed-result-card-loss">
                            <span className="completed-result-label">{labels.packetLoss}</span>
                            <strong className="completed-result-value">{packetLossPct.toFixed(1)}</strong>
                            <span className="completed-result-unit">%</span>
                        </article>
                    </div>
                </div>
            ) : (
                <div className="gauges-grid single">
                    <Gauge
                        title={gaugeTitle}
                        speed={activeSpeed}
                        isTesting={isTesting}
                        stateLabel={stateLabel}
                        scaleUnitLabel="Mbps"
                        scaleHint={scaleHint}
                        comparisonLabel={inactiveLabel}
                        comparisonValue={`${inactiveSpeed.toFixed(2)} Mbps`}
                        activeMetricLabel={labels.activeMetric}
                        rangeLabel={labels.rangeLabel}
                        referenceLabel={labels.referenceLabel}
                    />
                </div>
            )}
            <div className="meter-capability-card">
                <div className="meter-capability-head">
                    <div className="meter-capability-copy">
                        <span className="meter-summary-label">{labels.capabilityLabel}</span>
                        <strong className="meter-capability-value">{capabilityTitle}</strong>
                        <p className="meter-capability-note">{capabilityNote}</p>
                    </div>
                    <button
                        type="button"
                        className="meter-info-button"
                        aria-expanded={isCapabilityInfoOpen}
                        aria-label={labels.capabilityInfoButton}
                        title={labels.capabilityInfoButton}
                        onClick={() => setIsCapabilityInfoOpen((value) => !value)}
                    >
                        i
                    </button>
                </div>
                {isCapabilityInfoOpen ? (
                    <div className="meter-info-panel">
                        <p className="meter-info-title">{labels.capabilityInfoTitle}</p>
                        <p className="meter-info-copy">{labels.capabilityInfoBody}</p>
                    </div>
                ) : null}
            </div>
            <div className="meter-secondary-values">
                <span className={showUpload ? '' : 'is-active'}>{labels.download}: {downloadSpeed.toFixed(2)} Mbps</span>
                <span className={showUpload ? 'is-active' : ''}>{labels.upload}: {uploadSpeed.toFixed(2)} Mbps</span>
                <span>{labels.latency}: {latencyMs.toFixed(1)} ms</span>
                <span>{labels.jitter}: {jitterMs.toFixed(1)} ms</span>
                <span>{labels.packetLoss}: {packetLossPct.toFixed(1)}%</span>
                <span>{labels.latencyQuality}: {latencyQualityLabel}</span>
            </div>
        </div>
    );
};

export default Speedometer;