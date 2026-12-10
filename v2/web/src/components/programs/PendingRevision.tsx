import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { useProgramBuilderContext } from '#/contexts/program-builder-context'

export function PendingRevision() {
  const { pendingSummary, save, isSaving, saveError, discard, isRevising } =
    useProgramBuilderContext()
  const isBusy = isSaving || isRevising

  if (pendingSummary === null) {
    return null
  }
  return (
    <Card className="bg-main text-main-foreground">
      <CardContent className="flex flex-col gap-3">
        <p className="font-heading">Unsaved changes from Claude</p>
        <p>{pendingSummary}</p>
        <div className="flex gap-3">
          <Button variant="neutral" disabled={isBusy} onClick={save}>
            {isSaving ? 'Saving…' : 'Save changes'}
          </Button>
          <Button variant="neutral" disabled={isBusy} onClick={discard}>
            Discard
          </Button>
        </div>
        {saveError && <p className="text-danger">{saveError.message}</p>}
      </CardContent>
    </Card>
  )
}
