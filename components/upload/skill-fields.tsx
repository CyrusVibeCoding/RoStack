import { agents } from "@/lib/categories";
import type { SkillInfo } from "@/lib/catalog-types";
import { FormField } from "@/components/ui/floating-input";

export function SkillFields({ info }: { info?: SkillInfo }) {
  return <section className="content-panel form-panel">
    <h2>Using this skill</h2>
    <fieldset className="agent-options"><legend>Supported AI agents</legend>
      {agents.map(agent => <label key={agent}><input type="checkbox" name="agents" value={agent}
        defaultChecked={info ? info.agents.includes(agent) : agent === "Agent-agnostic"} /> {agent}</label>)}
    </fieldset>
    <div className="field-pair">
      <FormField name="version" label="Version" required maxLength={40} initial={info?.version ?? "1.0.0"} />
      <FormField name="license" label="License" required maxLength={120} initial={info?.license} />
    </div>
    <FormField name="installation" label="Installation instructions" type="textarea" rows={3} maxLength={4000} initial={info?.installation} />
    <FormField name="usage" label="Usage instructions" type="textarea" rows={3} maxLength={4000} initial={info?.usage} />
  </section>;
}

