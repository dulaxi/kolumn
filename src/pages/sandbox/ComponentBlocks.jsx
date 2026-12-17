import { useState } from 'react'
import { Tray, Plus, Gear, Trash, Folder, Funnel, Check } from '@phosphor-icons/react'
import Avatar from '../../components/ui/Avatar'
import ProfilePicture from '../../components/ui/ProfilePicture'
import { InkDefs } from '../../components/ui/profilePicture/ink'
import { PICTURE_COLOURS } from '../../components/ui/profilePicture/colours'
import { PICTURE_STYLES } from '../../components/ui/profilePicture/styles'
import Badge from '../../components/ui/Badge'
import Breadcrumb from '../../components/ui/Breadcrumb'
import Button from '../../components/ui/Button'
import Calendar from '../../components/ui/Calendar'
import Card from '../../components/ui/Card'
import Checkbox from '../../components/ui/Checkbox'
import CodeBlock from '../../components/ui/CodeBlock'
import ColorSwatches from '../../components/ui/ColorSwatches'
import EmptyState from '../../components/ui/EmptyState'
import Field from '../../components/ui/Field'
import FieldError from '../../components/ui/FieldError'
import FilterPill from '../../components/ui/FilterPill'
import InlineNotice from '../../components/ui/InlineNotice'
import Input from '../../components/ui/Input'
import Kbd from '../../components/ui/Kbd'
import LetterWave from '../../components/ui/LetterWave'
import ListRow from '../../components/ui/ListRow'
import Menu from '../../components/ui/Menu'
import Modal from '../../components/ui/Modal'
import NotFoundState from '../../components/ui/NotFoundState'
import Popover, { PANEL_SURFACE } from '../../components/ui/Popover'
import Progress from '../../components/ui/Progress'
import ScrollToLatest from '../../components/ui/ScrollToLatest'
import SegmentedControl from '../../components/ui/SegmentedControl'
import Select from '../../components/ui/Select'
import Skeleton from '../../components/ui/Skeleton'
import Spinner from '../../components/ui/Spinner'
import Stack, { Row } from '../../components/ui/Stack'
import Switch from '../../components/ui/Switch'
import Tabs from '../../components/ui/Tabs'
import Textarea from '../../components/ui/Textarea'
import ThinkingWave from '../../components/ui/ThinkingWave'
import Tooltip from '../../components/ui/Tooltip'
import { DIALOG_PANEL, DIALOG_TITLE, DIALOG_ACTIONS } from '../../constants/dialogStyles'
import { Section, Block, Demo } from './catalogParts'

// Hover and focus have no prop, so a sample says how to see them
// ("hover", "Tab") instead of faking the state with copied styles.
const HOVER = 'hover / press / Tab to focus'

const SELECT_OPTIONS = [
  { value: 'one', label: 'Option one' },
  { value: 'two', label: 'Option two' },
  { value: 'three', label: 'Option three' },
]

function ButtonBlock() {
  const variants = ['primary', 'secondary', 'ghost', 'destructive']
  const sizes = ['sm', 'md', 'lg', 'xl', 'cta', 'marketing']
  return (
    <Block name="Button" note="Variants by size. Hover, press and focus are live: use the mouse and Tab.">
      {variants.map((v) => (
        <Demo key={v} label={`variant="${v}" · ${HOVER}`}>
          {sizes.map((s) => (
            <Button key={s} variant={v} size={s}>{s}</Button>
          ))}
          <Button variant={v} size="icon-sm" aria-label="Add"><Plus size={16} /></Button>
          <Button variant={v} size="icon-md" aria-label="Add"><Plus size={16} /></Button>
          <Button variant={v} size="icon-lg" aria-label="Add"><Plus size={20} /></Button>
        </Demo>
      ))}
      <Demo label="disabled · loading">
        {variants.map((v) => (
          <Button key={v} variant={v} disabled>{v}</Button>
        ))}
        {variants.map((v) => (
          <Button key={v} variant={v} loading loadingText="Saving…">{v}</Button>
        ))}
      </Demo>
    </Block>
  )
}

function InputBlock() {
  return (
    <Block name="Input" note="Four variants; error keeps its red border while focused.">
      <Demo label={`variant default / filled / large / bordered · ${HOVER}`}>
        <div className="w-48"><Input placeholder="default" /></div>
        <div className="w-48"><Input variant="filled" placeholder="filled" /></div>
        <div className="w-48"><Input variant="large" placeholder="large" /></div>
        <div className="w-48"><Input variant="bordered" placeholder="bordered" /></div>
      </Demo>
      <Demo label="leadingIcon · error · disabled">
        <div className="w-48"><Input variant="filled" leadingIcon={<Folder size={16} />} placeholder="with icon" /></div>
        <div className="w-48"><Input variant="filled" error defaultValue="Invalid" /></div>
        <div className="w-48"><Input variant="filled" disabled placeholder="disabled" /></div>
      </Demo>
    </Block>
  )
}

function OverlayBlocks() {
  const [modal, setModal] = useState(false)
  const [menu, setMenu] = useState(false)
  const [pop, setPop] = useState(false)
  const [filter, setFilter] = useState(false)
  const [checked, setChecked] = useState(true)
  return (
    <>
      <Block name="Modal" note="Opens a real dialog over the page (Escape or the backdrop closes it).">
        <Demo label="trigger">
          <Button variant="secondary" onClick={() => setModal(true)}>Open modal</Button>
        </Demo>
        <Modal open={modal} onClose={() => setModal(false)} ariaLabel="Example dialog">
          <div className={`${DIALOG_PANEL} w-[400px] max-w-[calc(100vw-2rem)] p-6`}>
            <h3 className={`${DIALOG_TITLE} mb-2`}>Example dialog</h3>
            <p className="mb-4 text-body text-[var(--text-secondary)]">A real Modal with the shared dialog surface.</p>
            <div className={DIALOG_ACTIONS}>
              <Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button>
              <Button onClick={() => setModal(false)}>Confirm</Button>
            </div>
          </div>
        </Modal>
      </Block>

      <Block name="Popover" note="Anchored overlay. PANEL_SURFACE is the shared menu panel look, shown in place on the right.">
        <Demo label="trigger · PANEL_SURFACE">
          <Popover
            open={pop}
            onOpenChange={setPop}
            panel={<p className="px-2 py-1 text-body text-[var(--text-primary)]">Popover content</p>}
          >
            <Button variant="secondary" onClick={() => setPop((o) => !o)}>Open popover</Button>
          </Popover>
          <div className={PANEL_SURFACE}>
            <p className="px-2 py-1 text-body text-[var(--text-primary)]">PANEL_SURFACE</p>
          </div>
        </Demo>
      </Block>

      <Block name="Menu" note="Item with icon, description, shortcut, destructive, selected, checkbox; plus Sub, Divider, Label.">
        <Demo label="trigger">
          <Menu
            open={menu}
            onOpenChange={setMenu}
            panel={
              <>
                <Menu.Label>Menu.Label</Menu.Label>
                <Menu.Item icon={<Gear size={16} />}>With icon</Menu.Item>
                <Menu.Item shortcut="⌘K">With shortcut</Menu.Item>
                <Menu.Item description="Second line, 12px secondary">With description</Menu.Item>
                <Menu.Item selected icon={<Check size={16} />}>Selected</Menu.Item>
                <Menu.Item checkbox selected>Checkbox on</Menu.Item>
                <Menu.Item checkbox>Checkbox off</Menu.Item>
                <Menu.Item value="Name" chevron>Sort by</Menu.Item>
                <Menu.Sub label="Menu.Sub" icon={<Folder size={16} />}>
                  <Menu.Item>Nested one</Menu.Item>
                  <Menu.Item>Nested two</Menu.Item>
                </Menu.Sub>
                <Menu.Divider />
                <Menu.Item destructive icon={<Trash size={16} />}>Destructive</Menu.Item>
              </>
            }
          >
            <Button variant="secondary" onClick={() => setMenu((o) => !o)}>Open menu</Button>
          </Menu>
        </Demo>
      </Block>

      <Block name="FilterPill" note="The toolbar dropdown trigger: text pill or icon-only, with an active state.">
        <Demo label="label · active · icon + tooltip">
          <FilterPill label="Priority" placement="bottom-start" onOpenChange={setFilter}>
            <Menu.Item>Any priority</Menu.Item>
            <Menu.Item>High</Menu.Item>
          </FilterPill>
          <FilterPill label="Assignee: Me" active placement="bottom-start">
            <Menu.Item>Anyone</Menu.Item>
          </FilterPill>
          <FilterPill icon={<Funnel size={16} />} tooltip="Filter" placement="bottom-start">
            <Menu.Item>Filter</Menu.Item>
          </FilterPill>
          <span className="sr-only">{String(filter)}</span>
        </Demo>
      </Block>

      <Block name="Tooltip" note="Hover or focus the button; a shortcut shows after the label.">
        <Demo label="hover me">
          <Tooltip content="Search"><Button variant="secondary">Plain</Button></Tooltip>
          <Tooltip content="Search" shortcut="⌘K"><Button variant="secondary">With shortcut</Button></Tooltip>
          <Tooltip content="Below" placement="bottom"><Button variant="secondary">Bottom</Button></Tooltip>
        </Demo>
      </Block>

      <Block name="Checkbox" note="Space toggles. Error is the red box edge.">
        <Demo label={`unchecked / checked / error / disabled · ${HOVER}`}>
          <Checkbox checked={checked} onCheckedChange={setChecked} label="Interactive" />
          <Checkbox checked={false} label="Unchecked" />
          <Checkbox checked={false} error label="Error" />
          <Checkbox checked disabled label="Disabled" />
        </Demo>
      </Block>
    </>
  )
}

function FormBlocks() {
  const [sw, setSw] = useState(true)
  const [seg, setSeg] = useState('one')
  const [sel, setSel] = useState('two')
  const [tab, setTab] = useState('all')
  const [swatch, setSwatch] = useState('blue')
  return (
    <>
      <Block name="ColorSwatches" note="Every colour picker: 24px dots, the chosen one a 1px ink ring 2px out.">
        <Demo label={`one chosen · ${HOVER}`}>
          <ColorSwatches
            ariaLabel="Example colour"
            value={swatch}
            onChange={setSwatch}
            options={[
              { value: 'blue', color: 'var(--fill-accent)', label: 'Blue', tooltip: 'Blue' },
              { value: 'soft', color: 'var(--ink-soft)', label: 'Ink soft', tooltip: 'Ink soft' },
              { value: 'ink', color: 'var(--ink)', label: 'Ink', tooltip: 'Ink' },
              { value: 'mist', color: 'var(--color-mist)', label: 'Mist', tooltip: 'Mist' },
            ]}
          />
        </Demo>
      </Block>

      <Block name="Switch">
        <Demo label={`on / off / disabled · ${HOVER}`}>
          <Switch checked={sw} onCheckedChange={setSw} label="Interactive" />
          <Switch checked={false} label="Off" />
          <Switch checked disabled label="Disabled on" />
          <Switch checked={false} disabled label="Disabled off" />
        </Demo>
      </Block>

      <Block name="Textarea" note="Same field rules as Input; bare is the inline editor's.">
        <Demo label="default / filled / error / disabled / bare">
        <div className="w-48"><Textarea rows={2} placeholder="default" /></div>
        <div className="w-48"><Textarea variant="filled" rows={2} placeholder="filled" /></div>
        <div className="w-48"><Textarea rows={2} error defaultValue="Invalid" /></div>
        <div className="w-48"><Textarea rows={2} disabled placeholder="disabled" /></div>
        <div className="w-48"><Textarea variant="bare" rows={2} placeholder="bare" className="text-body" /></div>
        </Demo>
      </Block>

      <Block name="Select" note="Trigger is a filled Input; the list is a Menu.">
        <Demo label="value · placeholder · error · disabled">
          <Select value={sel} onValueChange={setSel} options={SELECT_OPTIONS} className="w-48" aria-label="Select" />
          <Select value="" onValueChange={() => {}} options={SELECT_OPTIONS} placeholder="Placeholder" className="w-48" aria-label="Empty select" />
          <Select value="one" onValueChange={() => {}} options={SELECT_OPTIONS} error className="w-48" aria-label="Error select" />
          <Select value="one" onValueChange={() => {}} options={SELECT_OPTIONS} disabled className="w-48" aria-label="Disabled select" />
        </Demo>
      </Block>

      <Block name="Field" note="Label, one control, and a help line or its error.">
        <Demo label="help · error" className="items-start">
          <Field label="Name" htmlFor="cat-field-help" help="Shown on your boards." className="w-56">
            <Input id="cat-field-help" variant="filled" defaultValue="Ada" />
          </Field>
          <Field label="Email" htmlFor="cat-field-err" error="Enter a valid email." className="w-56">
            <Input id="cat-field-err" variant="filled" defaultValue="ada@" />
          </Field>
        </Demo>
      </Block>

      <Block name="FieldError" note="One input's validation line.">
        <Demo label="default">
          <FieldError>Enter a valid email.</FieldError>
        </Demo>
      </Block>

      <Block name="SegmentedControl" note="Radiogroup with a sliding thumb; flush sits among toolbar buttons.">
        <Demo label="labels · flush">
          <SegmentedControl
            ariaLabel="Labels"
            value={seg}
            onChange={setSeg}
            options={[{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }, { value: 'three', label: 'Three' }]}
          />
          <SegmentedControl
            ariaLabel="Flush"
            flush
            value={seg}
            onChange={setSeg}
            options={[{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }]}
          />
        </Demo>
      </Block>

      <Block name="Tabs" note="Underline tabs; arrows, Home and End move.">
        <Demo label="with count">
          <Tabs
            ariaLabel="Example tabs"
            value={tab}
            onValueChange={setTab}
            items={[{ value: 'all', label: 'All', count: 12 }, { value: 'mine', label: 'Mine' }, { value: 'done', label: 'Done' }]}
          />
        </Demo>
      </Block>
    </>
  )
}

function DisplayBlocks() {
  const [date, setDate] = useState('2026-12-10')
  return (
    <>
      <Block name="Avatar">
        <Demo label="xs / sm / md / lg · ringed">
          {['xs', 'sm', 'md', 'lg'].map((s) => <Avatar key={s} name="Ada Lovelace" size={s} />)}
          <Avatar name="Grace Hopper" size="lg" ringed />
          <Avatar name="Alan Turing" size="lg" />
        </Demo>
      </Block>

      <Block name="ProfilePicture" note="A seeded drawing on a soft colour wash. One block of ink filters (InkDefs) per page. Unknown style or colour renders nothing.">
        <InkDefs />
        <Demo label="every style · 40">
          {PICTURE_STYLES.map((st, i) => <ProfilePicture key={st.id} picture={{ style: st.id, seed: i + 3, colour: PICTURE_COLOURS[i % PICTURE_COLOURS.length].name }} size={40} />)}
        </Demo>
        <Demo label="sizes 16 / 24 / 32 / 40 · ringed">
          {[16, 24, 32, 40].map((sz) => <ProfilePicture key={sz} picture={{ style: '8a', seed: 6, colour: 'Honey' }} size={sz} />)}
          <ProfilePicture picture={{ style: '5d', seed: 2, colour: 'Blue' }} size={32} ringed />
        </Demo>
      </Block>

      <Block name="Badge">
        <Demo label="neutral · accent">
          <Badge>Preview</Badge>
          <Badge tone="accent">New</Badge>
        </Demo>
      </Block>

      <Block name="Kbd">
        <Demo label="one chip per key">
          <Kbd>⌘</Kbd><Kbd>K</Kbd><Kbd>Esc</Kbd>
        </Demo>
      </Block>

      <Block name="Card" note="Panels and tiles: 12px radius, hairline edge.">
        <Demo label="surface / raised / outline · padding sm / md / lg">
          <Card className="w-44">surface</Card>
          <Card variant="raised" padding="sm" className="w-44">raised, sm</Card>
          <Card variant="outline" padding="lg" className="w-44">outline, lg</Card>
        </Demo>
      </Block>

      <Block name="ListRow" note="Hover fills; selected is mauve-cream and stays so on hover.">
        <Demo label={`rest / selected / static · ${HOVER}`} className="items-stretch">
          <div className="w-64">
            <ListRow icon={<Folder size={16} />} title="Interactive row" onClick={() => {}} />
            <ListRow icon={<Folder size={16} />} title="Selected row" selected onClick={() => {}} />
            <ListRow icon={<Folder size={16} />} title="With description" description="Second line" trailing={<Kbd>⌘1</Kbd>} onClick={() => {}} />
            <ListRow title="Static row" />
          </div>
        </Demo>
      </Block>

      <Block name="Stack" note="Stack is a column and Row a centred row, both spaced by a --gap-* step.">
        <Demo label="Stack gap xs…xl">
          {['xs', 'sm', 'md', 'lg', 'xl'].map((g) => (
            <Stack key={g} gap={g}>
              <div className="h-4 w-8 rounded-md bg-[var(--fill-secondary-active)]" />
              <div className="h-4 w-8 rounded-md bg-[var(--fill-secondary-active)]" />
            </Stack>
          ))}
        </Demo>
        <Demo label="Row gap xs…xl" className="items-start">
          {['xs', 'sm', 'md', 'lg', 'xl'].map((g) => (
            <Row key={g} gap={g}>
              <div className="h-4 w-4 rounded-md bg-[var(--fill-secondary-active)]" />
              <div className="h-4 w-4 rounded-md bg-[var(--fill-secondary-active)]" />
            </Row>
          ))}
        </Demo>
      </Block>

      <Block name="Breadcrumb">
        <Demo label="links · current page">
          <Breadcrumb items={[{ label: 'Projects', href: '#' }, { label: 'Klay FM', href: '#' }, { label: 'Roadmap' }]} />
        </Demo>
      </Block>

      <Block name="Calendar" note="Selection is mauve-cream; today is a 1px ring.">
        <Demo label="controlled">
          <div className={PANEL_SURFACE}><Calendar value={date} onChange={setDate} /></div>
        </Demo>
      </Block>

      <Block name="CodeBlock">
        <Demo label="with language and copy button">
          <CodeBlock language="js" code={'const answer = 42\nconsole.log(answer)'} className="w-80" />
        </Demo>
      </Block>

      <Block name="Progress">
        <Demo label="neutral / warning / danger · sm / md · label" className="items-stretch">
          <div className="flex w-72 flex-col gap-[var(--gap-sm)]">
            <Progress value={40} label="Neutral" />
            <Progress value={70} tone="warning" label="Warning" />
            <Progress value={95} tone="danger" label="Danger" />
            <Progress value={50} size="sm" label="Small" />
          </div>
        </Demo>
      </Block>
    </>
  )
}

function FeedbackBlocks() {
  return (
    <>
      <Block name="InlineNotice" note="The persistent tier: variant shows only in the icon colour.">
        <Demo label="info / error / warn / danger / success · action · dismiss" className="items-stretch">
          <div className="flex w-full max-w-xl flex-col gap-[var(--gap-sm)]">
            {['info', 'error', 'warn', 'danger', 'success'].map((v) => (
              <InlineNotice key={v} variant={v}>{`variant="${v}"`}</InlineNotice>
            ))}
            <InlineNotice variant="error" action={<Button size="sm" variant="secondary">Retry</Button>} onDismiss={() => {}}>
              With action and dismiss
            </InlineNotice>
          </div>
        </Demo>
      </Block>

      <Block name="Skeleton" note="Invisible for the first 500ms of a load, then breathes.">
        <Demo label="block / line / circle / pill · ai tone">
          <Skeleton width={80} height={32} />
          <Skeleton variant="line" width={120} />
          <Skeleton variant="circle" width={32} height={32} />
          <Skeleton variant="pill" width={80} height={24} />
          <Skeleton tone="ai" width={120} height={32} />
        </Demo>
      </Block>

      <Block name="Spinner">
        <Demo label="size 16 / 20 / 32">
          <Spinner size={16} /><Spinner /><Spinner size={32} />
        </Demo>
      </Block>

      <Block name="LetterWave" note="Used by Button loading; typing tone is the chat indicator.">
        <Demo label="button / typing">
          <LetterWave text="Working on it" />
          <LetterWave text="Thinking" tone="typing" />
        </Demo>
      </Block>

      <Block name="ThinkingWave" note="A random working word each mount.">
        <Demo label="default"><ThinkingWave /></Demo>
      </Block>

      <Block name="ScrollToLatest" note="Presentational; the caller positions it.">
        <Demo label="visible"><ScrollToLatest visible onClick={() => {}} /></Demo>
      </Block>

      <Block name="EmptyState">
        <Demo label="icon · Klay" className="items-start">
          <EmptyState icon={Tray} title="Nothing here yet" body="Create a board to get started." action={<Button>New board</Button>} className="w-72" />
          <EmptyState klay="converse" title="Looking to start a chat?" body="Ask about your boards." className="w-72" />
        </Demo>
      </Block>

      <Block name="NotFoundState">
        <Demo label="inline">
          <NotFoundState eyebrow="404" title="Nothing at this address" body="The page may have moved." actions={[{ label: 'Go home', to: '/' }]} className="w-80 py-4" />
        </Demo>
      </Block>
    </>
  )
}

export default function ComponentBlocks() {
  return (
    <Section id="components" title="Components" note="Every file in components/ui/. Overlays open real instances.">
      <ButtonBlock />
      <InputBlock />
      <OverlayBlocks />
      <FormBlocks />
      <DisplayBlocks />
      <FeedbackBlocks />
    </Section>
  )
}
