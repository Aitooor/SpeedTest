import React from 'react';
import { SpeedTestResult } from '../types';

const RESULTS_PER_PAGE = 5;

interface ResultsHistoryProps {
    results: SpeedTestResult[];
    onClearResults: () => void;
    labels: {
        localComparison: string;
        historyTitle: string;
        noResultsYet: string;
        download: string;
        upload: string;
        latency: string;
        jitter: string;
        packetLoss: string;
        clearResults: string;
        testsSaved: string;
        bestDownload: string;
        bestUpload: string;
        bestLatency: string;
        bestJitter: string;
        bestPacketLoss: string;
        latestEntry: string;
        averageDownload: string;
        averageUpload: string;
        averageLatency: string;
        trendSummary: string;
        previousPage: string;
        nextPage: string;
        pageLabel: string;
        ofLabel: string;
        showingLabel: string;
        sortBy: string;
        sortDownload: string;
        sortUpload: string;
        sortLatency: string;
        bestOnPage: string;
    };
}

type SortKey = 'download' | 'upload' | 'latency';

const getVisiblePageItems = (currentPage: number, totalPages: number): Array<number | 'ellipsis'> => {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    if (currentPage <= 3) {
        return [1, 2, 3, 4, 'ellipsis', totalPages];
    }

    if (currentPage >= totalPages - 2) {
        return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }

    return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
};

const ResultsHistory: React.FC<ResultsHistoryProps> = ({ results, onClearResults, labels }) => {
    const [currentPage, setCurrentPage] = React.useState(1);
    const [sortKey, setSortKey] = React.useState<SortKey>('download');
    const bestDownload = results.length > 0 ? Math.max(...results.map((result) => result.downloadSpeed)) : 0;
    const bestUpload = results.length > 0 ? Math.max(...results.map((result) => result.uploadSpeed)) : 0;
    const bestLatency = results.length > 0 ? Math.min(...results.map((result) => result.latencyMs || Number.POSITIVE_INFINITY)) : 0;
    const bestJitter = results.length > 0 ? Math.min(...results.map((result) => result.jitterMs || Number.POSITIVE_INFINITY)) : 0;
    const bestPacketLoss = results.length > 0 ? Math.min(...results.map((result) => result.packetLossPct || Number.POSITIVE_INFINITY)) : 0;
    const latestResult = results[0] ?? null;
    const avgDownload =
        results.length > 0
            ? results.reduce((sum, result) => sum + result.downloadSpeed, 0) / results.length
            : 0;
    const avgUpload =
        results.length > 0
            ? results.reduce((sum, result) => sum + result.uploadSpeed, 0) / results.length
            : 0;
    const avgLatency =
        results.length > 0
            ? results.reduce((sum, result) => sum + result.latencyMs, 0) / results.length
            : 0;
    const sortedResults = React.useMemo(() => {
        const nextResults = [...results];

        nextResults.sort((left, right) => {
            if (sortKey === 'latency') {
                return left.latencyMs - right.latencyMs;
            }

            if (sortKey === 'upload') {
                return right.uploadSpeed - left.uploadSpeed;
            }

            return right.downloadSpeed - left.downloadSpeed;
        });

        return nextResults;
    }, [results, sortKey]);
    const totalPages = Math.max(1, Math.ceil(results.length / RESULTS_PER_PAGE));
    const currentPageSafe = Math.min(currentPage, totalPages);
    const startIndex = (currentPageSafe - 1) * RESULTS_PER_PAGE;
    const paginatedResults = sortedResults.slice(startIndex, startIndex + RESULTS_PER_PAGE);
    const visibleStart = results.length === 0 ? 0 : startIndex + 1;
    const visibleEnd = Math.min(startIndex + paginatedResults.length, results.length);
    const bestVisibleResult = paginatedResults[0] ?? null;
    const visiblePageItems = getVisiblePageItems(currentPageSafe, totalPages);

    React.useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    React.useEffect(() => {
        setCurrentPage(1);
    }, [sortKey]);

    const renderMetricCard = ({
        label,
        value,
        percent,
        barWidth,
        tone,
        featured = false,
    }: {
        label: string;
        value: string;
        percent: string;
        barWidth: number;
        tone: 'download' | 'upload' | 'latency' | 'jitter' | 'loss';
        featured?: boolean;
    }) => (
        <div className={`result-metric-card result-metric-card-${tone}${featured ? ' result-metric-card-featured' : ''}`}>
            <div className="result-metric-head">
                <p className="result-metric-label">{label}</p>
                <p className="result-metric-percent">{percent}</p>
            </div>
            <p className="result-value">{value}</p>
            <div className="result-bar-track">
                <div className={`result-bar-fill${tone === 'download' ? '' : ` ${tone}`}`} style={{ width: `${barWidth}%` }} />
            </div>
        </div>
    );

    const renderSpotlightMetric = ({
        label,
        value,
        percent,
        tone,
    }: {
        label: string;
        value: string;
        percent: string;
        tone: 'download' | 'upload' | 'latency';
    }) => (
        <div className={`result-spotlight-card result-spotlight-card-${tone}`}>
            <p className="result-spotlight-label">{label}</p>
            <strong className="result-spotlight-value">{value}</strong>
            <span className="result-spotlight-meta">{percent}</span>
        </div>
    );

    const renderPagination = (position?: 'bottom') => (
        <div className={`results-pagination-bar${position === 'bottom' ? ' results-pagination-bar-bottom' : ''}`}>
            <p className="results-pagination-summary">
                {labels.showingLabel} {visibleStart}-{visibleEnd} {labels.ofLabel} {results.length}
            </p>
            <div className="results-pagination-controls">
                <button
                    className="results-pagination-nav"
                    type="button"
                    aria-label={labels.previousPage}
                    disabled={currentPageSafe <= 1}
                    onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                >
                    &lsaquo;
                </button>
                <div className="results-pagination-pages" role="group" aria-label={labels.pageLabel}>
                    {visiblePageItems.map((item, index) =>
                        item === 'ellipsis' ? (
                            <span className="results-pagination-ellipsis" key={`ellipsis-${index}`} aria-hidden="true">
                                ...
                            </span>
                        ) : (
                            <button
                                className={`results-pagination-page${item === currentPageSafe ? ' is-active' : ''}`}
                                key={item}
                                type="button"
                                aria-current={item === currentPageSafe ? 'page' : undefined}
                                aria-label={`${labels.pageLabel} ${item}`}
                                onClick={() => setCurrentPage(item)}
                            >
                                {item}
                            </button>
                        )
                    )}
                </div>
                <span className="results-pagination-status">
                    {labels.pageLabel} {currentPageSafe} {labels.ofLabel} {totalPages}
                </span>
                <button
                    className="results-pagination-nav"
                    type="button"
                    aria-label={labels.nextPage}
                    disabled={currentPageSafe >= totalPages}
                    onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
                >
                    &rsaquo;
                </button>
            </div>
        </div>
    );

    const isBestVisible = (result: SpeedTestResult): boolean => {
        if (!bestVisibleResult) {
            return false;
        }

        return result.timestamp === bestVisibleResult.timestamp;
    };

    return (
        <div className="results-history">
            <div className="results-header section-head">
                <div>
                    <p className="eyebrow">{labels.localComparison}</p>
                    <h2>{labels.historyTitle}</h2>
                </div>
                <button className="secondary-action danger" onClick={onClearResults} type="button">
                    {labels.clearResults}
                </button>
            </div>
            {results.length === 0 ? (
                <p className="empty-state">{labels.noResultsYet}</p>
            ) : (
                <>
                    <div className="results-dashboard-shell">
                        <div className="results-trend-toolbar">
                            <div className="results-trend-head">
                                <p className="results-trend-title">{labels.trendSummary}</p>
                                <div className="results-sort-controls" role="group" aria-label={labels.sortBy}>
                                    <span className="results-sort-label">{labels.sortBy}</span>
                                    <button
                                        className={`results-sort-chip${sortKey === 'download' ? ' is-active' : ''}`}
                                        onClick={() => setSortKey('download')}
                                        type="button"
                                    >
                                        {labels.sortDownload}
                                    </button>
                                    <button
                                        className={`results-sort-chip${sortKey === 'upload' ? ' is-active' : ''}`}
                                        onClick={() => setSortKey('upload')}
                                        type="button"
                                    >
                                        {labels.sortUpload}
                                    </button>
                                    <button
                                        className={`results-sort-chip${sortKey === 'latency' ? ' is-active' : ''}`}
                                        onClick={() => setSortKey('latency')}
                                        type="button"
                                    >
                                        {labels.sortLatency}
                                    </button>
                                </div>
                            </div>
                            <div className="results-trend-chips">
                                <span>{labels.averageDownload}: {avgDownload.toFixed(2)} Mbps</span>
                                <span>{labels.averageUpload}: {avgUpload.toFixed(2)} Mbps</span>
                                <span>{labels.averageLatency}: {avgLatency.toFixed(1)} ms</span>
                            </div>
                        </div>
                        <div className="results-overview">
                            <div className="results-overview-card">
                                <span className="results-overview-label">{labels.testsSaved}</span>
                                <strong className="results-overview-value">{results.length}</strong>
                            </div>
                            <div className="results-overview-card results-overview-card-download">
                                <span className="results-overview-label">{labels.bestDownload}</span>
                                <strong className="results-overview-value">{bestDownload.toFixed(2)} Mbps</strong>
                            </div>
                            <div className="results-overview-card results-overview-card-upload">
                                <span className="results-overview-label">{labels.bestUpload}</span>
                                <strong className="results-overview-value">{bestUpload.toFixed(2)} Mbps</strong>
                            </div>
                            <div className="results-overview-card results-overview-card-latency">
                                <span className="results-overview-label">{labels.bestLatency}</span>
                                <strong className="results-overview-value">{Number.isFinite(bestLatency) ? `${bestLatency.toFixed(1)} ms` : '--'}</strong>
                            </div>
                            <div className="results-overview-card results-overview-card-jitter">
                                <span className="results-overview-label">{labels.bestJitter}</span>
                                <strong className="results-overview-value">{Number.isFinite(bestJitter) ? `${bestJitter.toFixed(1)} ms` : '--'}</strong>
                            </div>
                            <div className="results-overview-card results-overview-card-loss">
                                <span className="results-overview-label">{labels.bestPacketLoss}</span>
                                <strong className="results-overview-value">{Number.isFinite(bestPacketLoss) ? `${bestPacketLoss.toFixed(1)} %` : '--'}</strong>
                            </div>
                        </div>
                    </div>
                    {renderPagination()}
                    <ul className="results-list">
                    {paginatedResults.map((result, index) => (
                        <li className={`result-row${isBestVisible(result) ? ' result-row-best-visible' : ''}`} key={`${result.timestamp}-${index}`}>
                            <div className="result-card-layout">
                                <div className="result-summary-column">
                                    <div className="result-card-head">
                                        <div className="result-meta">
                                            <p className="result-time">{new Date(result.timestamp).toLocaleString()}</p>
                                            <p className="result-isp">{result.isp}</p>
                                        </div>
                                        <div className="result-badges">
                                            {latestResult?.timestamp === result.timestamp ? (
                                                <span className="result-badge latest">{labels.latestEntry}</span>
                                            ) : null}
                                            {isBestVisible(result) ? (
                                                <span className="result-badge best-visible">{labels.bestOnPage}</span>
                                            ) : null}
                                            <span className="result-rank">#{startIndex + index + 1}</span>
                                        </div>
                                    </div>
                                    <div className="result-spotlight-grid">
                                        {renderSpotlightMetric({
                                            label: labels.download,
                                            value: `${result.downloadSpeed.toFixed(2)} Mbps`,
                                            percent: `${Math.round(Math.min((result.downloadSpeed / Math.max(bestDownload, 1)) * 100, 100))}%`,
                                            tone: 'download',
                                        })}
                                        {renderSpotlightMetric({
                                            label: labels.upload,
                                            value: `${result.uploadSpeed.toFixed(2)} Mbps`,
                                            percent: `${Math.round(Math.min((result.uploadSpeed / Math.max(bestUpload, 1)) * 100, 100))}%`,
                                            tone: 'upload',
                                        })}
                                        {renderSpotlightMetric({
                                            label: labels.latency,
                                            value: `${result.latencyMs.toFixed(1)} ms`,
                                            percent: result.latencyMs > 0 && Number.isFinite(bestLatency) ? `${Math.max(Math.round((bestLatency / Math.max(result.latencyMs, 0.1)) * 100), 1)}%` : '--',
                                            tone: 'latency',
                                        })}
                                    </div>
                                    <div className="result-compact-metrics" aria-hidden="true">
                                        <span className="result-compact-chip">
                                            {labels.jitter}: {result.jitterMs.toFixed(1)} ms
                                        </span>
                                        <span className="result-compact-chip result-compact-chip-loss">
                                            {labels.packetLoss}: {result.packetLossPct.toFixed(1)} %
                                        </span>
                                    </div>
                                </div>
                                <div className="result-details-column">
                                    <div className="result-secondary-metrics">
                                        {renderMetricCard({
                                            label: labels.jitter,
                                            value: `${result.jitterMs.toFixed(1)} ms`,
                                            percent: result.jitterMs > 0 && Number.isFinite(bestJitter) ? `${Math.max(Math.round((bestJitter / Math.max(result.jitterMs, 0.1)) * 100), 1)}%` : '--',
                                            barWidth: result.jitterMs > 0 && Number.isFinite(bestJitter) ? Math.min((bestJitter / result.jitterMs) * 100, 100) : 0,
                                            tone: 'jitter',
                                        })}
                                        {renderMetricCard({
                                            label: labels.packetLoss,
                                            value: `${result.packetLossPct.toFixed(1)} %`,
                                            percent: Number.isFinite(bestPacketLoss) ? `${Math.max(Math.round((bestPacketLoss / Math.max(result.packetLossPct, 0.1)) * 100), 1)}%` : '--',
                                            barWidth: Math.min(Math.max(0, 100 - result.packetLossPct), 100),
                                            tone: 'loss',
                                        })}
                                    </div>
                                    <div className="result-primary-metrics">
                                        {renderMetricCard({
                                            label: labels.download,
                                            value: `${result.downloadSpeed.toFixed(2)} Mbps`,
                                            percent: `${Math.round(Math.min((result.downloadSpeed / Math.max(bestDownload, 1)) * 100, 100))}%`,
                                            barWidth: Math.min((result.downloadSpeed / Math.max(bestDownload, 1)) * 100, 100),
                                            tone: 'download',
                                            featured: true,
                                        })}
                                        {renderMetricCard({
                                            label: labels.upload,
                                            value: `${result.uploadSpeed.toFixed(2)} Mbps`,
                                            percent: `${Math.round(Math.min((result.uploadSpeed / Math.max(bestUpload, 1)) * 100, 100))}%`,
                                            barWidth: Math.min((result.uploadSpeed / Math.max(bestUpload, 1)) * 100, 100),
                                            tone: 'upload',
                                            featured: true,
                                        })}
                                        {renderMetricCard({
                                            label: labels.latency,
                                            value: `${result.latencyMs.toFixed(1)} ms`,
                                            percent: result.latencyMs > 0 && Number.isFinite(bestLatency) ? `${Math.max(Math.round((bestLatency / Math.max(result.latencyMs, 0.1)) * 100), 1)}%` : '--',
                                            barWidth: result.latencyMs > 0 && Number.isFinite(bestLatency) ? Math.min((bestLatency / result.latencyMs) * 100, 100) : 0,
                                            tone: 'latency',
                                            featured: true,
                                        })}
                                    </div>
                                </div>
                            </div>
                        </li>
                    ))}
                    </ul>
                    {renderPagination('bottom')}
                </>
            )}
        </div>
    );
};

export default ResultsHistory;