import { RootState } from '../../store';

export const selectUploadJobs = (state: RootState) => state.uploadManager.jobs;

export const selectActiveJobs = (state: RootState) =>
  state.uploadManager.jobs.filter((j) => j.status === 'pending' || j.status === 'uploading');

export const selectCompletedJobs = (state: RootState) =>
  state.uploadManager.jobs.filter((j) => j.status === 'completed');

export const selectFailedJobs = (state: RootState) =>
  state.uploadManager.jobs.filter((j) => j.status === 'error');

export const selectHasActiveUploads = (state: RootState) =>
  state.uploadManager.jobs.some((j) => j.status === 'pending' || j.status === 'uploading');

export const selectIsWidgetCollapsed = (state: RootState) =>
  state.uploadManager.isWidgetCollapsed;

export const selectTotalProgress = (state: RootState) => {
  const jobs = state.uploadManager.jobs;
  if (jobs.length === 0) return 0;
  const total = jobs.reduce((sum, j) => sum + j.totalSize, 0);
  const uploaded = jobs.reduce((sum, j) => sum + j.uploadedSize, 0);
  if (total === 0) return 0;
  return Math.round((uploaded / total) * 100);
};