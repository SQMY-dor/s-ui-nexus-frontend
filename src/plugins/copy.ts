import { push } from 'notivue'
import { i18n } from '@/locales'
import { writeClipboard } from './clipboard'

/**
 * Copies text to the clipboard and displays a localized success or error toast.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  const success = await writeClipboard(text)
  push[success ? 'success' : 'error']({
    message:
      i18n.global.t(success ? 'success' : 'failed') + ': ' + i18n.global.t('copyToClipboard'),
  })
  return success
}
