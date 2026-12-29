import { PluginInput, PluginScene } from './PluginPanel'
import { MakerScene, MakerInput } from './MakerPanel'
import { TradeScene, TradeInput } from './TradePanel'
import { PipelineScene, PipelineInput } from './PipelinePanel'
import { RenderScene, RenderInput } from './RenderPanel'
import { VisitsScene, VisitsInput } from './VisitsPanel'
import { DispatchScene, DispatchInput } from './DispatchPanel'
import { ListenerScene, ListenerInput } from './ListenerPanel'
import { CascadeScene, CascadeInput } from './CascadePanel'
import { MarkupScene, MarkupInput } from './MarkupPanel'
import { ReportScene, ReportInput } from './ReportPanel'
import { NeighborScene, NeighborInput } from './NeighborPanel'
import { DecisionScene, DecisionInput } from './DecisionPanel'
import { AggregateScene, AggregateInput } from './AggregatePanel'
import { JoinScene, JoinInput } from './JoinPanel'
import { QueryScene, QueryInput } from './QueryPanel'
import { PyInputScene, PyInputInput } from './PyInputPanel'
import { PyLabScene, PyLabInput } from './PyLabPanel'
import { PyDataScene, PyDataInput } from './PyDataPanel'
import { PyLoopScene, PyLoopInput } from './PyLoopPanel'
import { BucketsScene, BucketsInput } from './BucketsPanel'
import { TreeScene, TreeInput } from './TreePanel'
import { LineScene, LineInput } from './LinePanel'
import { ChainScene, ChainInput } from './ChainPanel'
import { FileScene, FileInput } from './FilePanel'
import { MemoryScene, MemoryInput } from './MemoryPanel'
import { GrowthScene, GrowthInput } from './GrowthPanel'
import { SortScene, SortInput } from './SortPanel'
import { SearchScene, SearchInput } from './SearchPanel'
import { SharedScene, SharedInput } from './SharedPanel'
import { TapeScene, TapeInput } from './TapePanel'
import { RowScene, RowInput } from './RowPanel'
import { CodeScene, CodeInput } from './Workbench'
import type { PuzzleProps } from './Puzzle'
import './pythonIcons.css'
export function Scene(props: PuzzleProps) {
  const { task } = props
  if (task.activity.kind === 'plugin') return <PluginScene activity={task.activity} />
  if (task.activity.kind === 'row') return <RowScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'tape') return <TapeScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'shared') return <SharedScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'search') return <SearchScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'sort') return <SortScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'growth') return <GrowthScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'memory') return <MemoryScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'file') return <FileScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'chain') return <ChainScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'line') return <LineScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'tree') return <TreeScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'buckets')
    return <BucketsScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pyLoop') return <PyLoopScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pyData') return <PyDataScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pyInput')
    return <PyInputScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pyLab') return <PyLabScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'query') return <QueryScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'join') return <JoinScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'aggregate')
    return <AggregateScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'decision')
    return <DecisionScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'neighbor')
    return <NeighborScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'report') return <ReportScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'markup') return <MarkupScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'cascade')
    return <CascadeScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'listener')
    return <ListenerScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'dispatch')
    return <DispatchScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'visits') return <VisitsScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'render') return <RenderScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pipeline')
    return <PipelineScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'trade') return <TradeScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'maker') return <MakerScene key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'c') return <CodeScene key={task.id} program={task.activity} {...props} />
  return null
}
export function Input(props: PuzzleProps) {
  if (props.task.activity.kind === 'plugin')
    return <PluginInput key={props.task.id} a={props.task.activity} {...props} />
  const { task } = props
  if (task.activity.kind === 'row') return <RowInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'tape') return <TapeInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'shared') return <SharedInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'search') return <SearchInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'sort') return <SortInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'growth') return <GrowthInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'memory') return <MemoryInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'file') return <FileInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'chain') return <ChainInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'line') return <LineInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'tree') return <TreeInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'buckets')
    return <BucketsInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pyLoop') return <PyLoopInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pyData') return <PyDataInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pyInput')
    return <PyInputInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pyLab') return <PyLabInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'query') return <QueryInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'join') return <JoinInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'aggregate')
    return <AggregateInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'decision')
    return <DecisionInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'neighbor')
    return <NeighborInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'report') return <ReportInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'markup') return <MarkupInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'cascade')
    return <CascadeInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'listener')
    return <ListenerInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'dispatch')
    return <DispatchInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'visits') return <VisitsInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'render') return <RenderInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'pipeline')
    return <PipelineInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'trade') return <TradeInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'maker') return <MakerInput key={task.id} a={task.activity} {...props} />
  if (task.activity.kind === 'c') return <CodeInput key={task.id} program={task.activity} {...props} />
  return null
}
export { Workshop } from '../app/Workshop'
export { PythonWorkshop } from '../app/PythonWorkshop'
export { Patterns } from '../app/Patterns'
export { Letters } from '../app/Letters'
export { Explore } from '../app/Explore'
export { Home } from '../app/Home'
export { Review } from '../app/Review'
export { advancedIcons } from '../art/advancedIcons'
export { EvidenceDetails } from '../app/EvidenceDetails'
export { RestoreFile, backupContents } from '../app/RestoreFile'
export { PluginWorkshop, PluginForm } from './PluginPanel'
export { PluginSubmit } from '../app/PluginSubmit'
export { workshops } from '../app/RestoreFile'
export { courses } from '../curriculum/fullCourses'
export { summaryAction } from '../app/summaryAction'
export { DataInfo } from '../app/RestoreFile'
