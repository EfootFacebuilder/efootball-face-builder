import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { saveTemplate } from '@/lib/db'
import { errorMessage } from '@/lib/utils'
import type { TemplateRecord } from '@/modules/template'
import { calibrateTemplate } from '@/modules/template-calibrate'
import { Row } from './SettingsParts'

interface Props {
  template: TemplateRecord
  onSaved: (record: TemplateRecord) => void
}

export function CalibrateButton({ template, onSaved }: Props) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const cal = template.calibration
  const previewBlob = cal?.preview ?? null

  useEffect(() => {
    if (!previewBlob) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(previewBlob)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [previewBlob])

  const run = async () => {
    setBusy(true)
    setError(null)
    try {
      const calibration = await calibrateTemplate(template.blob)
      const record: TemplateRecord = { ...template, calibration }
      await saveTemplate(record)
      onSaved(record)
      toast.show(`Calibrated: ${calibration.hits} of ${calibration.total} landmarks`)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Row k="Calibration" v={cal ? `${cal.hits} / ${cal.total} landmarks mapped` : 'Not calibrated yet'} />
      {previewUrl && <img src={previewUrl} alt="Landmarks found on the template" className="w-full" />}
      {error && <p className="px-4 py-3 text-xs text-red-300">{error}</p>}
      <div className="p-4">
        <Button block variant="secondary" icon="reset" loading={busy} onClick={() => void run()}>
          {cal ? 'Calibrate again' : 'Calibrate template'}
        </Button>
      </div>
    </>
  )
}
