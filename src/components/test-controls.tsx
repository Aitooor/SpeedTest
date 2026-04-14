import React from 'react';
import { runRealSpeedTest } from '../lib/speedtest';

export type TestPhase = 'idle' | 'warmup' | 'download' | 'upload' | 'finalizing';

interface TestControlsProps {
    onTestComplete: (result: { downloadSpeed: number; uploadSpeed: number; latencyMs: number; jitterMs: number; packetLossPct: number }) => void;
    onSpeedUpdate: (result: { downloadSpeed: number; uploadSpeed: number; latencyMs: number; jitterMs: number; packetLossPct: number }) => void;
    onTestingChange: (isTesting: boolean) => void;
    onPhaseChange: (phase: TestPhase) => void;
    labels: {
        readyToMeasure: string;
        checkingLatency: string;
        measuringDownload: string;
        measuringUpload: string;
        finalizing: string;
        runningTest: string;
        startTest: string;
        cancelTest: string;
        restartTest: string;
        cancelingTest: string;
        restartingTest: string;
    };
}

function isAbortError(error: unknown): boolean {
    return error instanceof DOMException && error.name === 'AbortError';
}

const TestControls: React.FC<TestControlsProps> = ({ onTestComplete, onSpeedUpdate, onTestingChange, onPhaseChange, labels }) => {
    const [isTesting, setIsTesting] = React.useState(false);
    const [phase, setPhase] = React.useState(labels.readyToMeasure);
    const [progress, setProgress] = React.useState(0);
    const abortControllerRef = React.useRef<AbortController | null>(null);
    const pendingRestartRef = React.useRef(false);
    const runIdRef = React.useRef(0);

    React.useEffect(() => {
        if (!isTesting) {
            setPhase(labels.readyToMeasure);
        }
    }, [isTesting, labels.readyToMeasure]);

    React.useEffect(() => {
        return () => {
            abortControllerRef.current?.abort(new DOMException('Component unmounted', 'AbortError'));
        };
    }, []);

    function startTest() {
        const controller = new AbortController();
        const nextRunId = runIdRef.current + 1;
        runIdRef.current = nextRunId;
        abortControllerRef.current = controller;

        setIsTesting(true);
        onTestingChange(true);
        onPhaseChange('warmup');
        onSpeedUpdate({ downloadSpeed: 0, uploadSpeed: 0, latencyMs: 0, jitterMs: 0, packetLossPct: 0 });
        setPhase(labels.checkingLatency);
        setProgress(0);

        const phaseLabelMap: Record<TestPhase, string> = {
            idle: labels.readyToMeasure,
            warmup: labels.checkingLatency,
            download: labels.measuringDownload,
            upload: labels.measuringUpload,
            finalizing: labels.finalizing,
        };

        runRealSpeedTest(
            {
                onPhaseChange: (nextPhase) => {
                    if (runIdRef.current !== nextRunId) {
                        return;
                    }

                    onPhaseChange(nextPhase as TestPhase);
                    setPhase(phaseLabelMap[nextPhase as TestPhase]);
                },
                onProgress: (nextProgress) => {
                    if (runIdRef.current !== nextRunId) {
                        return;
                    }

                    setProgress(Math.min(Math.max(nextProgress * 100, 0), 100));
                },
                onSpeedUpdate: (value) => {
                    if (runIdRef.current !== nextRunId) {
                        return;
                    }

                    onSpeedUpdate(value);
                },
            },
            { signal: controller.signal },
        )
            .then((result) => {
                if (runIdRef.current !== nextRunId) {
                    return;
                }

                onTestComplete(result);
                setProgress(100);
            })
            .catch((error) => {
                if (runIdRef.current !== nextRunId) {
                    return;
                }

                if (isAbortError(error)) {
                    setProgress(0);
                    onSpeedUpdate({ downloadSpeed: 0, uploadSpeed: 0, latencyMs: 0, jitterMs: 0, packetLossPct: 0 });
                    setPhase(pendingRestartRef.current ? labels.restartingTest : labels.cancelingTest);
                    return;
                }

                setPhase(labels.finalizing);
                setProgress(100);
            })
            .finally(() => {
                if (runIdRef.current !== nextRunId) {
                    return;
                }

                const shouldRestart = pendingRestartRef.current;
                pendingRestartRef.current = false;
                abortControllerRef.current = null;
                setIsTesting(false);
                onTestingChange(false);
                onPhaseChange('idle');
                setPhase(labels.readyToMeasure);

                if (shouldRestart) {
                    startTest();
                }
            });
    }

    const handleRunTest = () => {
        if (isTesting) {
            return;
        }

        pendingRestartRef.current = false;
        startTest();
    };

    const handleCancelTest = () => {
        if (!isTesting) {
            return;
        }

        pendingRestartRef.current = false;
        setPhase(labels.cancelingTest);
        abortControllerRef.current?.abort(new DOMException('User canceled test', 'AbortError'));
    };

    const handleRestartTest = () => {
        if (!isTesting) {
            handleRunTest();
            return;
        }

        pendingRestartRef.current = true;
        setPhase(labels.restartingTest);
        abortControllerRef.current?.abort(new DOMException('User restarted test', 'AbortError'));
    };

    return (
        <div className="test-controls-card">
            {isTesting ? (
                <div className="test-actions-row test-actions-row-top">
                    <button className="primary-cta" onClick={handleRestartTest} type="button">
                        {labels.restartTest}
                    </button>
                    <button className="secondary-action" onClick={handleCancelTest} type="button">
                        {labels.cancelTest}
                    </button>
                </div>
            ) : (
                <div className="test-actions-row test-actions-row-top single">
                    <button className="primary-cta" onClick={handleRunTest} type="button">
                        {labels.startTest}
                    </button>
                </div>
            )}
            <div className="test-controls">
                <div className="progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <p className="test-phase">{phase}</p>
            </div>
        </div>
    );
};

export default TestControls;