import { useMemo, useRef, useState } from 'react'
import './App.css'

type PartType = 'battery' | 'resistor' | 'led' | 'switch'

type CircuitPart = {
  id: string
  type: PartType
  resistance?: number
  closed?: boolean
}

type SampleCircuit = {
  id: string
  title: string
  level: string
  description: string
  voltage: number
  parts: CircuitPart[]
}

type CircuitIssue = {
  tone: 'good' | 'notice' | 'warning'
  title: string
  detail: string
}

const samples: SampleCircuit[] = [
  {
    id: 'ohms-law',
    title: "Ohm's law",
    level: 'CORE CONCEPT',
    description: 'See how resistance shapes current in a simple series circuit.',
    voltage: 6,
    parts: [
      { id: 'ohm-battery', type: 'battery' },
      { id: 'ohm-resistor', type: 'resistor', resistance: 1000 },
      { id: 'ohm-switch', type: 'switch', closed: true },
    ],
  },
  {
    id: 'led-protection',
    title: 'Protect an LED',
    level: 'COMPONENTS',
    description: 'Use a series resistor to keep LED current in a useful range.',
    voltage: 9,
    parts: [
      { id: 'led-battery', type: 'battery' },
      { id: 'led-resistor', type: 'resistor', resistance: 470 },
      { id: 'led-diode', type: 'led' },
      { id: 'led-switch', type: 'switch', closed: true },
    ],
  },
  {
    id: 'open-switch',
    title: 'Find the open switch',
    level: 'TROUBLESHOOTING',
    description: 'Trace the loop and find why no current is flowing.',
    voltage: 9,
    parts: [
      { id: 'open-battery', type: 'battery' },
      { id: 'open-resistor', type: 'resistor', resistance: 470 },
      { id: 'open-led', type: 'led' },
      { id: 'open-switch', type: 'switch', closed: false },
    ],
  },
]

const partNames: Record<PartType, string> = {
  battery: 'Battery',
  resistor: 'Resistor',
  led: 'LED',
  switch: 'Switch',
}

const paletteParts: PartType[] = ['battery', 'resistor', 'led', 'switch']
const maxLoadParts = 5

function PartIcon({ type }: { type: PartType }) {
  if (type === 'battery') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M16 5v8m0 6v8M9 13h14M12 19h8" />
      </svg>
    )
  }
  if (type === 'resistor') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M4 16h5l3-6 5 12 5-12 3 6h3" />
      </svg>
    )
  }
  if (type === 'led') {
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="m9 10 11 6-11 6zM21 10v12M4 16h5m12 0h7M20 7l4-4m-1 7 5-1" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M5 18h6m10 0h6M11 18l9-8" />
      <circle cx="11" cy="18" r="1.5" />
      <circle cx="21" cy="18" r="1.5" />
    </svg>
  )
}

function CircuitDiagram({
  parts,
  selectedPart,
  onSelectPart,
  onToggleSwitch,
  hasBattery,
  isOpen,
}: {
  parts: CircuitPart[]
  selectedPart: string | null
  onSelectPart: (part: CircuitPart) => void
  onToggleSwitch: (part: CircuitPart) => void
  hasBattery: boolean
  isOpen: boolean
}) {
  const loadParts = parts.filter((part) => part.type !== 'battery')
  const spacing = loadParts.length > 1 ? 450 / (loadParts.length - 1) : 0
  const positionedParts = loadParts.map((part, index) => ({
    part,
    x: loadParts.length === 1 ? 420 : 195 + spacing * index,
  }))
  const wireOrigin = hasBattery ? 104 : 50
  const firstPartX = positionedParts[0]?.x
  const lastPartX = positionedParts.at(-1)?.x

  return (
    <div className="diagram-scroll">
      <svg
        className="circuit-diagram"
        viewBox="0 0 760 310"
        role="group"
        aria-labelledby="diagram-title diagram-description"
      >
        <title id="diagram-title">Interactive series circuit diagram</title>
        <desc id="diagram-description">
          Select a component to inspect it. Select a switch to open or close it.
        </desc>
        <defs>
          <pattern id="dot-grid" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="#dfe7ed" />
          </pattern>
        </defs>
        <rect width="760" height="310" rx="14" fill="#fbfcfd" />
        <rect width="760" height="310" rx="14" fill="url(#dot-grid)" />
        <text x="34" y="34" className="diagram-note">SERIES CIRCUIT · SIMULATED</text>

        {hasBattery ? (
          <g className="diagram-part diagram-battery" aria-label="Battery source">
            <path d="M104 94V142M104 174V220" className="wire" />
            <path d="M83 142h42M91 174h26" className="battery-plate" />
            <text x="130" y="148" className="polarity">+</text>
            <text x="130" y="180" className="polarity">−</text>
            <text x="104" y="245" textAnchor="middle" className="part-label">Battery</text>
          </g>
        ) : (
          <g>
            <circle cx="104" cy="158" r="25" className="missing-source" />
            <text x="104" y="162" textAnchor="middle" className="missing-source-mark">?</text>
            <text x="104" y="205" textAnchor="middle" className="part-label">No battery</text>
          </g>
        )}

        <path
          d={
            firstPartX === undefined || lastPartX === undefined
              ? `M${wireOrigin} 94H730V220H${wireOrigin}`
              : `M${wireOrigin} 94H${firstPartX - 45} ${
                  positionedParts
                    .slice(0, -1)
                    .map(
                      ({ x }, index) =>
                        `M${x + 45} 94H${positionedParts[index + 1].x - 45}`,
                    )
                    .join(' ')
                } M${lastPartX + 45} 94H730V220H${wireOrigin}`
          }
          className={`wire${hasBattery ? '' : ' wire-muted'}`}
        />
        {isOpen && hasBattery && (
          <circle cx="730" cy="157" r="4" className="open-indicator" />
        )}

        {positionedParts.map(({ part, x }) => {
          const active = selectedPart === part.id
          const label =
            part.type === 'resistor'
              ? `${part.resistance ?? 330} Ω`
              : part.type === 'switch'
                ? part.closed
                  ? 'Closed'
                  : 'Open'
                : partNames[part.type]

          return (
            <g
              key={part.id}
              className={`diagram-part${active ? ' is-selected' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`${partNames[part.type]}: ${label}`}
              onClick={() =>
                part.type === 'switch' ? onToggleSwitch(part) : onSelectPart(part)
              }
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  part.type === 'switch' ? onToggleSwitch(part) : onSelectPart(part)
                }
              }}
            >
              <title>
                {part.type === 'switch'
                  ? 'Select to open or close the switch'
                  : `Select ${partNames[part.type]}`}
              </title>
              <circle cx={x} cy="94" r="34" className="selection-ring" />
              {part.type === 'resistor' && (
                <g className="component-symbol">
                  <path d={`M${x - 45} 94h20m50 0h20`} className="wire" />
                  <path
                    d={`M${x - 25} 94l8-12 10 24 10-24 10 24 10-24 2 12`}
                    className="resistor-line"
                  />
                </g>
              )}
              {part.type === 'led' && (
                <g className="component-symbol">
                  <path d={`M${x - 45} 94h18m34 0h38`} className="wire" />
                  <path d={`m${x - 27} 79 25 15-25 15z`} className="led-triangle" />
                  <path d={`M${x + 2} 78v32`} className="led-bar" />
                  <path d={`m${x + 10} 76 9-9m-3 15 10-2`} className="led-ray" />
                </g>
              )}
              {part.type === 'switch' && (
                <g className="component-symbol">
                  <path d={`M${x - 45} 94h27m36 0h27`} className="wire" />
                  <circle cx={x - 18} cy="94" r="3.5" className="switch-contact" />
                  <circle cx={x + 18} cy="94" r="3.5" className="switch-contact" />
                  <path
                    d={
                      part.closed
                        ? `M${x - 18} 94h36`
                        : `M${x - 18} 94l29-19`
                    }
                    className="switch-blade"
                  />
                </g>
              )}
              <text x={x} y="151" textAnchor="middle" className="part-label">
                {part.type === 'resistor'
                  ? 'Resistor'
                  : part.type === 'led'
                    ? 'LED'
                    : 'Switch'}
              </text>
              <text x={x} y="169" textAnchor="middle" className="part-value">
                {label}
              </text>
            </g>
          )
        })}
        <text x="104" y="275" textAnchor="middle" className="diagram-small">
          DC SOURCE
        </text>
        <text x="720" y="275" textAnchor="end" className="diagram-small">
          RETURN PATH
        </text>
      </svg>
    </div>
  )
}

function App() {
  const [activeSampleId, setActiveSampleId] = useState(samples[1].id)
  const [parts, setParts] = useState<CircuitPart[]>(samples[1].parts)
  const [selectedPart, setSelectedPart] = useState<string | null>(null)
  const [learnMode, setLearnMode] = useState(true)
  const [learnStep, setLearnStep] = useState(0)
  const nextPartId = useRef(0)

  const activeSample =
    samples.find((sample) => sample.id === activeSampleId) ?? samples[0]

  const simulation = useMemo(() => {
    const hasBattery = parts.some((part) => part.type === 'battery')
    const hasLed = parts.some((part) => part.type === 'led')
    const resistors = parts.filter((part) => part.type === 'resistor')
    const resistance = resistors.reduce(
      (total, part) => total + (part.resistance ?? 330),
      0,
    )
    const openSwitch = parts.some(
      (part) => part.type === 'switch' && !part.closed,
    )
    const supplyVoltage = hasBattery ? activeSample.voltage : 0
    const ledVoltage = hasLed ? 2 : 0
    const hasLoad = hasLed || resistance > 0
    const current =
      !hasBattery || openSwitch
        ? 0
        : resistance > 0
          ? Math.max(0, (supplyVoltage - ledVoltage) / resistance)
          : null

    return {
      hasBattery,
      hasLed,
      resistance,
      openSwitch,
      supplyVoltage,
      ledVoltage,
      hasLoad,
      current,
      resistorVoltage: current === null ? null : current * resistance,
    }
  }, [activeSample.voltage, parts])

  const issues = useMemo<CircuitIssue[]>(() => {
    const findings: CircuitIssue[] = []

    if (!simulation.hasBattery) {
      findings.push({
        tone: 'warning',
        title: 'No battery in the circuit',
        detail: 'Add a battery to provide a voltage source.',
      })
    }
    if (simulation.openSwitch) {
      findings.push({
        tone: 'notice',
        title: 'The circuit path is open',
        detail: 'Close the switch to complete the loop and allow current to flow.',
      })
    }
    if (simulation.hasLed && simulation.resistance === 0) {
      findings.push({
        tone: 'warning',
        title: 'Add a series resistor for the LED',
        detail: 'A resistor limits current and helps protect the LED in this model.',
      })
    }
    if (
      simulation.current !== null &&
      simulation.current > 0.02 &&
      !simulation.openSwitch
    ) {
      findings.push({
        tone: 'warning',
        title: 'Current is above the learning target',
        detail: 'Try a higher resistance and compare the simulated current.',
      })
    }
    if (!simulation.hasLoad && simulation.hasBattery) {
      findings.push({
        tone: 'notice',
        title: 'Add a load to the circuit',
        detail: 'Place a resistor or LED in the loop to explore current flow.',
      })
    }

    return findings
  }, [simulation])

  const learnSteps = useMemo(() => {
    const currentText =
      simulation.current === null
        ? 'Current cannot be calculated until the circuit has a load with resistance.'
        : simulation.current === 0
          ? 'The simulated current is 0 mA because there is no complete powered path.'
          : `The simplified model gives about ${(simulation.current * 1000).toFixed(1)} mA.`

    return [
      {
        title: 'Start with the source',
        text: simulation.hasBattery
          ? `This circuit uses a ${simulation.supplyVoltage} V battery. Voltage is the push that can move charge around a complete loop.`
          : 'A circuit needs a source. Add a battery to provide voltage.',
      },
      {
        title: 'Trace the loop',
        text: simulation.openSwitch
          ? 'The switch is open, so the path is broken. Close it to complete the loop.'
          : 'Follow the wire from the battery, through each component, and back to the source.',
      },
      {
        title: "Apply Ohm's law",
        text:
          simulation.resistance > 0 &&
          simulation.current !== null &&
          simulation.current > 0
            ? `For the resistor path, I = V ÷ R. There is ${simulation.supplyVoltage - simulation.ledVoltage} V across ${simulation.resistance} Ω, so current is about ${(simulation.current * 1000).toFixed(1)} mA.`
            : currentText,
      },
      {
        title: 'Check the result',
        text:
          issues.length > 0
            ? `Look at the circuit checks: ${issues[0].title.toLowerCase()}. Adjust one component and observe what changes.`
            : 'No basic issues found. Change a component value and see how the current responds.',
      },
    ]
  }, [issues, simulation])

  const selectSample = (sample: SampleCircuit) => {
    setActiveSampleId(sample.id)
    setParts(sample.parts.map((part) => ({ ...part })))
    setSelectedPart(null)
    setLearnStep(0)
  }

  const addPart = (type: PartType) => {
    if (type === 'battery' && parts.some((part) => part.type === 'battery')) {
      return
    }
    if (
      type !== 'battery' &&
      parts.filter((part) => part.type !== 'battery').length >= maxLoadParts
    ) {
      return
    }
    const part: CircuitPart = {
      id: `custom-${nextPartId.current++}`,
      type,
      ...(type === 'resistor' ? { resistance: 330 } : {}),
      ...(type === 'switch' ? { closed: true } : {}),
    }
    setParts((currentParts) => [...currentParts, part])
    setSelectedPart(part.id)
  }

  const updateResistance = (id: string, value: string) => {
    const resistance = Number(value)
    setParts((currentParts) =>
      currentParts.map((part) =>
        part.id === id
          ? { ...part, resistance: Number.isFinite(resistance) ? resistance : 0 }
          : part,
      ),
    )
  }

  const toggleSwitch = (part: CircuitPart) => {
    setParts((currentParts) =>
      currentParts.map((currentPart) =>
        currentPart.id === part.id
          ? { ...currentPart, closed: !currentPart.closed }
          : currentPart,
      ),
    )
    setSelectedPart(part.id)
  }

  const removePart = (id: string) => {
    setParts((currentParts) => currentParts.filter((part) => part.id !== id))
    setSelectedPart(null)
  }

  const loadPartCount = parts.filter((part) => part.type !== 'battery').length
  const selected = parts.find((part) => part.id === selectedPart)
  const currentMilliamps =
    simulation.current === null ? null : simulation.current * 1000

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#workspace" aria-label="E-Connector Buddy home">
          <span className="brand-mark" aria-hidden="true">e</span>
          <span>E-Connector <strong>Buddy</strong></span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#workspace" className="nav-link active">Workspace</a>
          <button
            type="button"
            className="nav-link nav-button"
            onClick={() => setLearnMode(true)}
          >
            Learning path
          </button>
        </nav>
        <div className="topbar-right">
          <span className="offline-status"><span /> Local simulator</span>
          <button
            className={`mode-toggle${learnMode ? ' is-on' : ''}`}
            onClick={() => setLearnMode((enabled) => !enabled)}
            aria-pressed={learnMode}
          >
            <span className="mode-icon">✦</span>
            Learn Mode
            <span className="toggle-dot" />
          </button>
        </div>
      </header>

      <main className="page-content" id="workspace">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">YOUR ELECTRONICS LAB</p>
            <h1>Circuit workspace</h1>
            <p className="welcome-copy">
              Build a simple circuit, run a simulation, and learn what happens.
            </p>
          </div>
          <div className="level-chip"><span>●</span> Beginner level</div>
        </section>

        <section className="sample-section" aria-labelledby="samples-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p>
              <h2 id="samples-heading">Start with a sample</h2>
            </div>
            <span className="sample-count">03 guided circuits</span>
          </div>
          <div className="sample-grid">
            {samples.map((sample, index) => (
              <button
                key={sample.id}
                className={`sample-card${activeSampleId === sample.id ? ' is-active' : ''}`}
                onClick={() => selectSample(sample)}
                aria-pressed={activeSampleId === sample.id}
              >
                <span className={`sample-art sample-art-${index + 1}`}>
                  <span className="sample-art-wire" />
                  <span className="sample-art-part">{index === 0 ? 'Ω' : index === 1 ? '↗' : '⏻'}</span>
                  <span className="sample-art-dot" />
                </span>
                <span className="sample-card-copy">
                  <span className="sample-level">{sample.level}</span>
                  <span className="sample-title">{sample.title}</span>
                  <span className="sample-description">{sample.description}</span>
                </span>
                <span className="sample-arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </section>

        <div className="workspace-grid">
          <section className="workspace-column">
            <div className="panel circuit-panel">
              <div className="panel-heading">
                <div>
                  <div className="panel-title-row">
                    <span className="panel-icon circuit-icon">⌁</span>
                    <h2>{activeSample.title}</h2>
                    <span className="live-tag"><span /> LIVE</span>
                  </div>
                  <p className="panel-subtitle">{activeSample.description}</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => selectSample(activeSample)}
                  aria-label="Reset circuit to the selected sample"
                >
                  <span aria-hidden="true">↺</span> Reset
                </button>
              </div>

              <CircuitDiagram
                parts={parts}
                selectedPart={selectedPart}
                onSelectPart={(part) => setSelectedPart(part.id)}
                onToggleSwitch={toggleSwitch}
                hasBattery={simulation.hasBattery}
                isOpen={simulation.openSwitch}
              />
              <div className="diagram-legend">
                <span><i className="legend-dot current-dot" /> Current path</span>
                <span><i className="legend-dot component-dot" /> Select a component to inspect</span>
                <span className="model-note">Simplified DC model</span>
              </div>
            </div>

            <div className="panel palette-panel">
              <div className="palette-heading">
                <div>
                  <h2>Component palette</h2>
                  <p>Add a part to your series circuit.</p>
                </div>
                <span className="palette-hint">CLICK TO ADD</span>
              </div>
              <div className="palette-grid">
                {paletteParts.map((type) => {
                  const batteryAlreadyAdded =
                    type === 'battery' && simulation.hasBattery
                  const paletteFull =
                    type !== 'battery' && loadPartCount >= maxLoadParts
                  return (
                    <button
                      className="palette-item"
                      key={type}
                      onClick={() => addPart(type)}
                      disabled={batteryAlreadyAdded || paletteFull}
                      title={
                        batteryAlreadyAdded
                          ? 'This sample already has a battery'
                          : paletteFull
                            ? 'The learning circuit supports up to five load components'
                          : `Add ${partNames[type]}`
                      }
                    >
                      <span className={`palette-icon icon-${type}`}>
                        <PartIcon type={type} />
                      </span>
                      <span>{partNames[type]}</span>
                      <span className="add-mark" aria-hidden="true">+</span>
                    </button>
                  )
                })}
              </div>
              {selected && (
                <div className="component-inspector">
                  <div className="inspector-name">
                    <span className={`inspector-bullet icon-${selected.type}`} />
                    <span>{partNames[selected.type]} selected</span>
                  </div>
                  {selected.type === 'resistor' && (
                    <label className="value-control">
                      Resistance
                      <span>
                        <input
                          type="number"
                          min="1"
                          max="100000"
                          step="10"
                          value={selected.resistance ?? 330}
                          onChange={(event) =>
                            updateResistance(selected.id, event.target.value)
                          }
                        />
                        <b>Ω</b>
                      </span>
                    </label>
                  )}
                  {selected.type === 'switch' && (
                    <button
                      className="switch-control"
                      onClick={() => toggleSwitch(selected)}
                    >
                      Switch is {selected.closed ? 'closed' : 'open'}
                      <span>{selected.closed ? 'Open it' : 'Close it'}</span>
                    </button>
                  )}
                  {selected.type === 'led' && (
                    <p className="inspector-hint">Modelled with a 2.0 V forward drop.</p>
                  )}
                  {selected.type === 'battery' && (
                    <p className="inspector-hint">
                      {activeSample.voltage} V source for this sample.
                    </p>
                  )}
                  <button
                    className="remove-part"
                    onClick={() => removePart(selected.id)}
                  >
                    Remove component
                  </button>
                </div>
              )}
            </div>
          </section>

          <aside className="side-column">
            <section className="panel simulation-panel" aria-labelledby="simulation-heading">
              <div className="side-panel-heading">
                <div className="side-heading-icon">⌁</div>
                <div>
                  <p className="eyebrow">INSTANT FEEDBACK</p>
                  <h2 id="simulation-heading">Simulation</h2>
                </div>
                <span className="sim-running"><i /> RUNNING</span>
              </div>
              <div className="metric-grid">
                <div className="metric-card">
                  <span className="metric-label">SOURCE VOLTAGE</span>
                  <span className="metric-value">{simulation.supplyVoltage.toFixed(1)}<small>V</small></span>
                  <span className="metric-foot">Battery</span>
                </div>
                <div className="metric-card metric-highlight">
                  <span className="metric-label">CIRCUIT CURRENT</span>
                  <span className="metric-value">
                    {currentMilliamps === null ? '—' : currentMilliamps.toFixed(1)}
                    <small>mA</small>
                  </span>
                  <span className="metric-foot">
                    {simulation.openSwitch ? 'Path is open' : 'Series path'}
                  </span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">RESISTOR DROP</span>
                  <span className="metric-value">
                    {simulation.resistorVoltage === null
                      ? '—'
                      : simulation.resistorVoltage.toFixed(1)}
                    <small>V</small>
                  </span>
                  <span className="metric-foot">
                    {simulation.resistance > 0
                      ? `${simulation.resistance} Ω total`
                      : 'No resistor'}
                  </span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">LED DROP</span>
                  <span className="metric-value">
                    {simulation.hasLed ? simulation.ledVoltage.toFixed(1) : '0.0'}
                    <small>V</small>
                  </span>
                  <span className="metric-foot">
                    {simulation.hasLed ? 'Approx. forward voltage' : 'No LED'}
                  </span>
                </div>
              </div>
              <div className="formula-card">
                <span className="formula-symbol">ƒ</span>
                <div>
                  <strong>Ohm's law</strong>
                  <span>
                    I = V ÷ R <i>·</i>{' '}
                    {simulation.current === null
                      ? 'Add a load'
                      : `${currentMilliamps?.toFixed(1)} mA`}
                  </span>
                </div>
              </div>
              <p className="simulation-disclaimer">
                Learning model only. Real components may behave differently.
              </p>
            </section>

            <section className="panel checks-panel" aria-labelledby="checks-heading">
              <div className="checks-heading">
                <div>
                  <p className="eyebrow">CIRCUIT REVIEW</p>
                  <h2 id="checks-heading">Quick checks</h2>
                </div>
                <span className="check-count">{issues.length}</span>
              </div>
              <div className="issue-list" aria-live="polite">
                {issues.length === 0 ? (
                  <div className="issue-item issue-good">
                    <span className="issue-symbol">✓</span>
                    <span>
                      <strong>Looks good</strong>
                      <small>No basic issues found in this circuit.</small>
                    </span>
                  </div>
                ) : (
                  issues.map((issue) => (
                    <div className={`issue-item issue-${issue.tone}`} key={issue.title}>
                      <span className="issue-symbol">
                        {issue.tone === 'warning' ? '!' : 'i'}
                      </span>
                      <span>
                        <strong>{issue.title}</strong>
                        <small>{issue.detail}</small>
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>

            {learnMode && (
              <section className="panel learn-panel" id="learn-mode" aria-labelledby="learn-heading">
                <div className="learn-topline">
                  <span className="learn-badge"><span>✦</span> LEARN MODE</span>
                  <span className="step-count">STEP {learnStep + 1} / {learnSteps.length}</span>
                </div>
                <div className="learn-progress" aria-label={`Step ${learnStep + 1} of ${learnSteps.length}`}>
                  {learnSteps.map((step, index) => (
                    <span
                      key={step.title}
                      className={index <= learnStep ? 'is-complete' : ''}
                    />
                  ))}
                </div>
                <h2 id="learn-heading">{learnSteps[learnStep].title}</h2>
                <p className="learn-copy">{learnSteps[learnStep].text}</p>
                <div className="learn-controls">
                  <button
                    className="learn-back"
                    onClick={() => setLearnStep((step) => Math.max(0, step - 1))}
                    disabled={learnStep === 0}
                  >
                    ← Back
                  </button>
                  <button
                    className="learn-next"
                    onClick={() =>
                      setLearnStep((step) => Math.min(learnSteps.length - 1, step + 1))
                    }
                    disabled={learnStep === learnSteps.length - 1}
                  >
                    Next step <span aria-hidden="true">→</span>
                  </button>
                </div>
              </section>
            )}
          </aside>
        </div>
        <footer className="page-footer">
          <span><span className="footer-spark">✦</span> Made for curious minds.</span>
          <span>Simulated circuits are for learning, not hardware validation.</span>
        </footer>
      </main>
    </div>
  )
}

export default App
