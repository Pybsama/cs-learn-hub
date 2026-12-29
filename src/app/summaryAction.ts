import { courses } from '../curriculum/fullCourses'
import { toolHref } from './courseRoute'

// Preserve the original tool links and the choice IDs in saved stopping points.
// Course authors can select their own tool per lesson, or set '*' as the default.
export function summaryAction(course: string, id: string, final: boolean, solution?: string) {
  const { tools, lessonTools, completion } = courses[course]
  if (final && completion) {
    if (course === 'cs50p' && completion.href === '#/cs50p/workshop/project')
      return { href: completion.href, label: 'Open Python workshop', choice: 'python-workshop' }
    return { ...completion, choice: completion.href === '#/studio' ? 'workshop' : 'completion' }
  }
  const tool = tools?.find((t) => t.id === (lessonTools?.[id] ?? lessonTools?.['*']))
  if (!tool) return
  const href = toolHref(course, tool)
  if (course === 'cs50p' && href === '#/cs50p/workshop')
    return {
      href: solution ?? href,
      label: solution ? 'Edit your solution' : 'Try your own code',
      choice: 'python-workshop',
    }
  if (course === 'cs50x' && href === '#/studio')
    return { href, label: 'Try the studio', choice: 'workshop' }
  if (course === 'cs50x' && href === '#/lab')
    return { href, label: 'Make a postcard', choice: 'postcard' }
  return { href, label: tool.label, choice: tool.id }
}
