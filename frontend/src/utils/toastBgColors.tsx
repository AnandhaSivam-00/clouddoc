import { toastColors } from '../styles/colors';

export const successToastStyle = {
  style: {
    background: toastColors.success.background,
    color: '#fff',
    border: `1px solid ${toastColors.success.border}`,
  },
};

export const errorToastStyle = {
  style: {
    background: toastColors.error.background,
    color: '#fff',
    border: `1px solid ${toastColors.error.border}`,
  },
};

export const infoToastStyle = {
  style: {
    background: toastColors.info.background,
    color: '#fff',
    border: `1px solid ${toastColors.info.border}`,
  },
};

export const warningToastStyle = {
  style: {
    background: toastColors.warning.background,
    color: '#fff',
    border: `1px solid ${toastColors.warning.border}`,
  },
};

// Permission-specific toast styles
export const successPermissionToastStyle = {
  style: {
    background: toastColors.success.background,
    color: '#fff',
    border: `1px solid ${toastColors.success.border}`,
  },
};

export const errorPermissionToastStyle = {
  style: {
    background: toastColors.error.background,
    color: '#fff',
    border: `1px solid ${toastColors.error.border}`,
  },
};

export const warningPermissionToastStyle = {
  style: {
    background: toastColors.warning.background,
    color: '#fff',
    border: `1px solid ${toastColors.warning.border}`,
  },
};
