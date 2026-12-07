import clsx from 'clsx';
import React, { useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import {
  connectPrivateServer,
  disconnectPrivateServer,
  getConnectedPrivateServerOrigin,
} from '@/services/privateServer';
import { eventDispatcher } from '@/utils/event';
import { BoxedList, SettingLabel, SettingsRow, Tips } from '../primitives';

interface PrivateServerFormProps {
  onBack?: () => void;
}

const primaryButtonClass = clsx(
  'btn btn-contrast',
  'h-10 min-h-10 rounded-lg border-0 px-5 text-sm font-medium',
  'focus-visible:ring-base-content/40 focus-visible:outline-hidden focus-visible:ring-2',
);

const disconnectButtonClass = clsx(
  'eink-bordered',
  'h-10 rounded-lg px-4 text-sm font-medium',
  'text-error hover:bg-error/10',
  'transition-colors duration-150',
  'focus-visible:ring-error/40 focus-visible:outline-hidden focus-visible:ring-2',
);

const PrivateServerForm: React.FC<PrivateServerFormProps> = () => {
  const _ = useTranslation();
  const connectedOrigin = getConnectedPrivateServerOrigin();
  const [serverUrl, setServerUrl] = useState(connectedOrigin ?? '');
  const [connecting, setConnecting] = useState(false);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (connecting) return;
    setConnecting(true);
    try {
      const info = await connectPrivateServer(serverUrl);
      eventDispatcher.dispatch('toast', {
        type: 'info',
        message: info.inviteOnly
          ? _('Connected to invite-only LuminaRead server. Reloading…')
          : _('Connected to self-hosted LuminaRead server. Reloading…'),
      });
      setTimeout(() => window.location.reload(), 500);
    } catch (err) {
      const message = err instanceof Error ? err.message : _('Failed to connect');
      eventDispatcher.dispatch('toast', { type: 'error', message });
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    disconnectPrivateServer();
    eventDispatcher.dispatch('toast', {
      type: 'info',
      message: _('Switched back to standalone mode. Reloading…'),
    });
    setTimeout(() => window.location.reload(), 400);
  };

  return (
    <div className='space-y-5'>
      <form onSubmit={handleConnect} className='space-y-4'>
        <BoxedList>
          <SettingsRow
            label={_('Server URL')}
            description={_('HTTPS origin of your self-hosted LuminaRead backend')}
          >
            <input
              type='url'
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder='https://books.yourdomain.com'
              className='input input-bordered h-9 w-full max-w-xs text-sm'
              autoCapitalize='none'
              autoCorrect='off'
              spellCheck={false}
              required
            />
          </SettingsRow>
          {connectedOrigin && (
            <SettingsRow label={_('Status')}>
              <SettingLabel>{connectedOrigin}</SettingLabel>
            </SettingsRow>
          )}
        </BoxedList>

        <div className='flex flex-wrap items-center gap-3 px-1'>
          <button type='submit' className={primaryButtonClass} disabled={connecting}>
            {connecting ? (
              <span className='loading loading-spinner loading-xs' />
            ) : connectedOrigin ? (
              _('Update Server')
            ) : (
              _('Connect Server')
            )}
          </button>
          {connectedOrigin && (
            <button type='button' className={disconnectButtonClass} onClick={handleDisconnect}>
              {_('Disconnect')}
            </button>
          )}
        </div>
      </form>

      <Tips>
        <li>
          {_(
            'Connect your private invite-only K3s or Docker LuminaRead server to unlock account sign-in, shared links, AI/TTS, and multi-device replica sync.',
          )}
        </li>
        <li>
          {_(
            'Leave disconnected to run LuminaRead in 100% standalone mode using Google Drive, WebDAV, S3, OneDrive, or iCloud directly.',
          )}
        </li>
      </Tips>
    </div>
  );
};

export default PrivateServerForm;
