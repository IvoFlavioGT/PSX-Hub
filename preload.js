const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hub', {
  showRemotePlay: () => ipcRenderer.invoke('remote:show'),
  hideRemotePlay: () => ipcRenderer.invoke('remote:hide'),
  showSite: site => ipcRenderer.invoke('web:show', site),
  navigate: (site, action) => ipcRenderer.invoke('web:nav', site, action),
  getProfile: () => ipcRenderer.invoke('profile:get'),
  onProfileUpdate: callback => ipcRenderer.on('profile:update', (_event, profile) => callback(profile)),
  onRemoteError: callback => ipcRenderer.on('remote:error', (_event, message) => callback(message))
});
