import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type UploadStatus = 'pending' | 'uploading' | 'completed' | 'error';

export interface UploadJob {
  id: string;
  fileName: string;
  totalSize: number;       // bytes
  uploadedSize: number;    // bytes
  progress: number;        // 0–100
  speed: number;           // bytes/sec
  status: UploadStatus;
  error: string | null;
  startedAt: number;       // Date.now()
  completedAt: number | null;
  retryData: {
    files: File[];
    folderId: string | null;
    isFolder: boolean;
    orgId: string | null;
  };
}

interface UploadManagerState {
  jobs: UploadJob[];
  isWidgetCollapsed: boolean;
}

const initialState: UploadManagerState = {
  jobs: [],
  isWidgetCollapsed: false,
};

const uploadManagerSlice = createSlice({
  name: 'uploadManager',
  initialState,
  reducers: {
    // Called when upload starts — adds a new job to the list
    // In uploadManagerSlice.ts — update addUploadJob reducer:
addUploadJob(state, action: PayloadAction<{
  id: string;
  fileName: string;
  totalSize: number;
  retryData: UploadJob['retryData'];
}>) {
  state.jobs.push({
    id: action.payload.id,
    fileName: action.payload.fileName,
    totalSize: action.payload.totalSize,
    uploadedSize: 0,
    progress: 0,
    speed: 0,
    status: 'pending',
    error: null,
    startedAt: Date.now(),
    completedAt: null,
    retryData: action.payload.retryData,
  });
},

    // Called repeatedly as XHR progress fires
    updateUploadProgress(state, action: PayloadAction<{
      id: string;
      uploadedSize: number;
      progress: number;
      speed: number;
    }>) {
      const job = state.jobs.find((j) => j.id === action.payload.id);
      if (!job) return;
      job.uploadedSize = action.payload.uploadedSize;
      job.progress = action.payload.progress;
      job.speed = action.payload.speed;
      job.status = 'uploading';
    },

    // Called when upload finishes successfully
    completeUploadJob(state, action: PayloadAction<{ id: string }>) {
      const job = state.jobs.find((j) => j.id === action.payload.id);
      if (!job) return;
      job.progress = 100;
      job.uploadedSize = job.totalSize;
      job.status = 'completed';
      job.completedAt = Date.now();
    },

    // Called when upload fails
    failUploadJob(state, action: PayloadAction<{
      id: string;
      error: string;
    }>) {
      const job = state.jobs.find((j) => j.id === action.payload.id);
      if (!job) return;
      job.status = 'error';
      job.error = action.payload.error;
    },

    // Retry — resets a failed job back to pending
    retryUploadJob(state, action: PayloadAction<{ id: string }>) {
      const job = state.jobs.find((j) => j.id === action.payload.id);
      if (!job) return;
      job.status = 'pending';
      job.progress = 0;
      job.uploadedSize = 0;
      job.speed = 0;
      job.error = null;
      job.completedAt = null;
      job.startedAt = Date.now();
    },

    // Remove a single completed/failed job from the list
    dismissUploadJob(state, action: PayloadAction<{ id: string }>) {
      state.jobs = state.jobs.filter((j) => j.id !== action.payload.id);
    },

    // Clear all completed jobs at once
    clearCompletedJobs(state) {
      state.jobs = state.jobs.filter((j) => j.status !== 'completed');
    },

    // Toggle the widget open/collapsed
    toggleWidgetCollapsed(state) {
      state.isWidgetCollapsed = !state.isWidgetCollapsed;
    },

    setWidgetCollapsed(state, action: PayloadAction<boolean>) {
      state.isWidgetCollapsed = action.payload;
    },
  },
});

export const {
  addUploadJob,
  updateUploadProgress,
  completeUploadJob,
  failUploadJob,
  retryUploadJob,
  dismissUploadJob,
  clearCompletedJobs,
  toggleWidgetCollapsed,
  setWidgetCollapsed,
} = uploadManagerSlice.actions;

export const uploadManagerSliceReducer = uploadManagerSlice.reducer;