import { useEnv } from '@/context/EnvContext';
import { useTranslation } from '@/hooks/useTranslation';
import Link from './Link';

const LegalLinks = () => {
  const _ = useTranslation();
  const { appService } = useEnv();

  const termsUrl =
    appService?.isIOSApp || appService?.isMacOSApp
      ? 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/'
      : 'https://www.gnu.org/licenses/agpl-3.0.html';

  return (
    <div className='my-2 flex flex-wrap justify-center gap-4 text-sm sm:text-xs'>
      <Link href={termsUrl} className='text-blue-500 underline hover:text-blue-600'>
        {_('License & Terms')}
      </Link>
      <Link
        href='https://github.com/Ujjwal-Devloper-5/LuminaRead/blob/main/SECURITY.md'
        className='text-blue-500 underline hover:text-blue-600'
      >
        {_('Security & Privacy')}
      </Link>
    </div>
  );
};

export default LegalLinks;
