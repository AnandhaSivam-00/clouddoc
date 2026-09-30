import { useDispatch, useSelector } from 'react-redux';
import {
    CheckCircle2,
    XCircle,
    ChevronDown,
    ChevronUp,
    X,
    RefreshCw,
    Upload,
} from 'lucide-react';
import {
    dismissUploadJob,
    clearCompletedJobs,
    toggleWidgetCollapsed,
    retryUploadJob,
    UploadJob,
} from './uploadManagerSlice';
import {
    selectUploadJobs,
    selectHasActiveUploads,
    selectIsWidgetCollapsed,
    selectTotalProgress,
} from './uploadManagerSelectors';
import type { AppDispatch } from '../../store';
import { uploadFiles } from '../../features/file-manager/fileManagerApi';

// ── Helpers ──────────────────────────────────────────────────────────────────

const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatSpeed = (bytesPerSec: number): string => {
    if (bytesPerSec <= 0) return '';
    if (bytesPerSec < 1024) return `${Math.round(bytesPerSec)} B/s`;
    if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
    return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
};

const getStatusColor = (status: UploadJob['status']) => {
    switch (status) {
        case 'completed': return 'text-green-400';
        case 'error': return 'text-red-400';
        case 'uploading': return 'text-[#FF7619]';
        default: return 'text-gray-400';
    }
};

const getProgressBarColor = (status: UploadJob['status']) => {
    switch (status) {
        case 'completed': return 'bg-green-400';
        case 'error': return 'bg-red-400';
        default: return 'bg-[#FF7619]';
    }
};

// ── Single Job Row ────────────────────────────────────────────────────────────

function JobRow({
    job,
    onDismiss,
    onRetry,
}: {
    job: UploadJob;
    onDismiss: (id: string) => void;
    onRetry: (id: string) => void;
}) {
    const isDone = job.status === 'completed' || job.status === 'error';
    const isActive = job.status === 'uploading' || job.status === 'pending';

    return (
        <div className="px-4 py-3 border-b border-white/5 last:border-b-0">
            {/* File name + status icon + dismiss */}
            <div className="flex items-center gap-2 mb-1.5">
                <div className="flex-1 min-w-0">
                    <p className="text-white text-xs font-medium truncate">{job.fileName}</p>
                </div>

                {/* Status icon */}
                {job.status === 'completed' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-400 shrink-0" />
                )}
                {job.status === 'error' && (
                    <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                )}

                {/* Retry button for failed */}
                {job.status === 'error' && (
                    <button
                        onClick={() => onRetry(job.id)}
                        className="text-gray-400 hover:text-white transition-colors shrink-0"
                        title="Retry upload"
                    >
                        <RefreshCw className="w-3 h-3" />
                    </button>
                )}

                {/* Dismiss button for done jobs */}
                {isDone && (
                    <button
                        onClick={() => onDismiss(job.id)}
                        className="text-gray-500 hover:text-white transition-colors shrink-0"
                        title="Dismiss"
                    >
                        <X className="w-3 h-3" />
                    </button>
                )}
            </div>

            {/* Progress bar */}
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                    className={`h-full rounded-full transition-all duration-300 ${getProgressBarColor(job.status)}`}
                    style={{ width: `${job.progress}%` }}
                />
            </div>

            {/* Status line */}
            <div className="flex items-center justify-between mt-1">
                {job.status === 'error' ? (
                    <p className="text-red-400 text-[10px] truncate flex-1 pr-2">
                        {job.error || 'Upload failed'}
                    </p>
                ) : (
                    <p className={`text-[10px] ${getStatusColor(job.status)}`}>
                        {job.status === 'completed' && 'Complete'}
                        {job.status === 'pending' && 'Waiting…'}
                        {job.status === 'uploading' && `${job.progress}%`}
                    </p>
                )}

                <p className="text-gray-500 text-[10px] shrink-0">
                    {isActive && job.speed > 0
                        ? `${formatBytes(job.uploadedSize)} / ${formatBytes(job.totalSize)} • ${formatSpeed(job.speed)}`
                        : formatBytes(job.totalSize)}
                </p>
            </div>
        </div>
    );
}

// ── Widget ────────────────────────────────────────────────────────────────────

export function UploadProgressWidget() {
    const dispatch = useDispatch<AppDispatch>();
    const jobs = useSelector(selectUploadJobs);
    const hasActive = useSelector(selectHasActiveUploads);
    const isCollapsed = useSelector(selectIsWidgetCollapsed);
    const totalProgress = useSelector(selectTotalProgress);

    // Don't render if nothing to show
    if (jobs.length === 0) return null;

    const activeCount = jobs.filter(
        (j) => j.status === 'uploading' || j.status === 'pending'
    ).length;
    const completedCount = jobs.filter((j) => j.status === 'completed').length;
    const failedCount = jobs.filter((j) => j.status === 'error').length;
    const hasCompleted = completedCount > 0;

    const headerLabel = hasActive
        ? `Uploading ${activeCount} item${activeCount !== 1 ? 's' : ''}…`
        : failedCount > 0
            ? `${failedCount} upload${failedCount !== 1 ? 's' : ''} failed`
            : `${completedCount} upload${completedCount !== 1 ? 's' : ''} complete`;

    return (
        <div
            className="fixed bottom-6 right-6 z-50 w-80 rounded-2xl border border-white/10 bg-[#1a1a2e] shadow-2xl shadow-black/40 overflow-hidden"
            style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.06)' }}
        >
            {/* ── Header ── */}
            <div
                className="flex items-center gap-3 px-4 py-3 cursor-pointer select-none hover:bg-white/5 transition-colors"
                onClick={() => dispatch(toggleWidgetCollapsed())}
            >
                {/* Upload icon with active pulse */}
                <div className="relative shrink-0">
                    <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${hasActive ? 'bg-[#FF7619]' : failedCount > 0 ? 'bg-red-500/20' : 'bg-green-500/20'
                            }`}
                    >
                        <Upload
                            className={`w-3.5 h-3.5 ${hasActive ? 'text-white' : failedCount > 0 ? 'text-red-400' : 'text-green-400'
                                }`}
                        />
                    </div>
                    {hasActive && (
                        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#FF7619] animate-pulse" />
                    )}
                </div>

                {/* Label + overall progress */}
                <div className="flex-1 min-w-0">
                    <p className="text-white text-xs font-semibold truncate">{headerLabel}</p>
                    {hasActive && (
                        <div className="flex items-center gap-2 mt-1">
                            <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-[#FF7619] rounded-full transition-all duration-300"
                                    style={{ width: `${totalProgress}%` }}
                                />
                            </div>
                            <span className="text-[10px] text-gray-400 shrink-0">{totalProgress}%</span>
                        </div>
                    )}
                </div>

                {/* Clear completed + collapse toggle */}
                <div className="flex items-center gap-1 shrink-0">
                    {hasCompleted && !hasActive && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                dispatch(clearCompletedJobs());
                            }}
                            className="text-[10px] text-gray-500 hover:text-white transition-colors px-1.5 py-0.5 rounded border border-white/10 hover:border-white/20"
                        >
                            Clear
                        </button>
                    )}
                    {isCollapsed ? (
                        <ChevronUp className="w-4 h-4 text-gray-400" />
                    ) : (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                    )}
                </div>
            </div>

            {/* ── Job list (collapsible) ── */}
            {!isCollapsed && (
                <div className="max-h-64 overflow-y-auto border-t border-white/5">
                    {jobs.map((job) => (
                        <JobRow
                            key={job.id}
                            job={job}
                            onDismiss={(id) => dispatch(dismissUploadJob({ id }))}
                            onRetry={(id) => {
                                const job = jobs.find((j) => j.id === id);
                                if (!job) return;
                                // Reset job state back to pending in the slice
                                dispatch(retryUploadJob({ id }));
                                // Re-dispatch the actual upload with the same parameters
                                dispatch(
                                    uploadFiles({
                                        files: job.retryData.files,
                                        folderId: job.retryData.folderId,
                                        isFolder: job.retryData.isFolder,
                                        orgId: job.retryData.orgId,
                                    })
                                );
                            }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}