import type { lessonState } from '../progress/navigation'

export function lessonAction(
  {
    run,
    complete,
    restartLesson,
  }: Pick<ReturnType<typeof lessonState>, 'run' | 'complete' | 'restartLesson'>,
  start = 'Start lesson',
) {
  if (run?.complete) return 'Lesson notes'
  if (run?.started === 0) return 'Try updated lesson'
  if (run) return complete ? 'Resume replay' : 'Resume lesson'
  if (restartLesson) return complete ? 'Replay lesson' : 'Restart lesson'
  return start
}
