import { EmptyState } from '@/components/ui/EmptyState'
import { LinkButton } from '@/components/ui/Button'

export default function NotFound() {
  return (
    <div className="p-4 pt-10">
      <EmptyState icon="alert" title="Page not found" text="This address does not exist in the app." action={<LinkButton to="/" block>Go to Home</LinkButton>} />
    </div>
  )
}
