import { Link } from 'react-router'
import { EmptyState, PageHeader } from '@/components/ui'

export function NotFoundPage({ title = 'Page not found', text = 'This link may be broken or the page may have moved.', back = '/' }: { title?: string; text?: string; back?: string }) {
  return (
    <div>
      <PageHeader title={title} back={back} />
      <EmptyState icon="compass" title={title} text={text} action={<Link to={back} className="retry-btn inline-block">Go back</Link>} />
    </div>
  )
}
