import React from 'react';

interface BestResultBannerProps {
    bestDownload: number | null;
    bestUpload: number | null;
    bestLatency: number | null;
    bestJitter: number | null;
    bestPacketLoss: number | null;
    downloadImprovement: number | null;
    uploadImprovement: number | null;
    labels: {
        bestPerformance: string;
        noRecords: string;
        runFirstTest: string;
        historicalRecord: string;
        download: string;
        upload: string;
        latency: string;
        jitter: string;
        packetLoss: string;
        peakMix: string;
        peakMeta: string;
        bestMeta: string;
        keepTrying: string;
        improvedBy: string;
    };
}

const BestResultBanner: React.FC<BestResultBannerProps> = ({
    bestDownload,
    bestUpload,
    bestLatency,
    bestJitter,
    bestPacketLoss,
    downloadImprovement,
    uploadImprovement,
    labels,
}) => {
    const hasDownloadImproved = downloadImprovement !== null && downloadImprovement > 0;
    const hasUploadImproved = uploadImprovement !== null && uploadImprovement > 0;
    const hasRecords = bestDownload !== null || bestUpload !== null;
    const highlightLabel = hasDownloadImproved || hasUploadImproved ? labels.historicalRecord : labels.keepTrying;
    const combinedPeak =
        bestDownload !== null && bestUpload !== null
            ? `${bestDownload.toFixed(0)} / ${bestUpload.toFixed(0)} Mbps`
            : bestDownload !== null
                ? `${bestDownload.toFixed(0)} Mbps`
                : bestUpload !== null
                    ? `${bestUpload.toFixed(0)} Mbps`
                    : '--';

    return (
        <div className="best-result-banner">
            <div className="best-banner-head">
                <div>
                    <p className="eyebrow">{labels.bestPerformance}</p>
                    <h2 className="banner-title">{hasRecords ? labels.historicalRecord : labels.noRecords}</h2>
                </div>
                <span className={`banner-status-pill${hasDownloadImproved || hasUploadImproved ? ' is-success' : ''}`}>
                    {highlightLabel}
                </span>
            </div>
            {hasRecords ? (
                <>
                    <div className="best-banner-hero-metric">
                        <span className="best-banner-hero-label">{labels.peakMix}</span>
                        <strong className="best-banner-hero-value">{combinedPeak}</strong>
                    </div>
                    <div className="best-banner-metrics">
                        <article className="best-metric-card best-metric-card-download">
                            <span className="best-metric-label">{labels.download}</span>
                            <strong className="best-metric-value">
                                {bestDownload !== null ? `${bestDownload.toFixed(2)} Mbps` : '--'}
                            </strong>
                            <span className="best-metric-meta">{labels.peakMeta}</span>
                        </article>
                        <article className="best-metric-card best-metric-card-upload">
                            <span className="best-metric-label">{labels.upload}</span>
                            <strong className="best-metric-value">
                                {bestUpload !== null ? `${bestUpload.toFixed(2)} Mbps` : '--'}
                            </strong>
                            <span className="best-metric-meta">{labels.peakMeta}</span>
                        </article>
                        <article className="best-metric-card best-metric-card-latency">
                            <span className="best-metric-label">{labels.latency}</span>
                            <strong className="best-metric-value">
                                {bestLatency !== null ? `${bestLatency.toFixed(1)} ms` : '--'}
                            </strong>
                            <span className="best-metric-meta">{labels.bestMeta}</span>
                        </article>
                        <article className="best-metric-card best-metric-card-jitter">
                            <span className="best-metric-label">{labels.jitter}</span>
                            <strong className="best-metric-value">
                                {bestJitter !== null ? `${bestJitter.toFixed(1)} ms` : '--'}
                            </strong>
                            <span className="best-metric-meta">{labels.bestMeta}</span>
                        </article>
                        <article className="best-metric-card best-metric-card-loss">
                            <span className="best-metric-label">{labels.packetLoss}</span>
                            <strong className="best-metric-value">
                                {bestPacketLoss !== null ? `${bestPacketLoss.toFixed(1)} %` : '--'}
                            </strong>
                            <span className="best-metric-meta">{labels.bestMeta}</span>
                        </article>
                    </div>
                    <div className="best-banner-insights">
                        {hasDownloadImproved ? (
                            <p className="banner-badge success">
                                {labels.download}: +{downloadImprovement.toFixed(1)}% {labels.improvedBy}
                            </p>
                        ) : null}
                        {hasUploadImproved ? (
                            <p className="banner-badge success">
                                {labels.upload}: +{uploadImprovement.toFixed(1)}% {labels.improvedBy}
                            </p>
                        ) : null}
                        {!hasDownloadImproved && !hasUploadImproved ? (
                            <p className="banner-note">{labels.keepTrying}</p>
                        ) : null}
                    </div>
                </>
            ) : (
                <>
                    <div className="best-banner-empty">
                        <div className="best-banner-empty-orb" aria-hidden="true" />
                        <p className="banner-note">{labels.runFirstTest}</p>
                    </div>
                </>
            )}
        </div>
    );
};

export default BestResultBanner;