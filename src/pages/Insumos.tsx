import { useMemo, useState } from "react";
import { Package, Plus, Minus, Check, Trash2, Pencil, List, Users, X, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { useSupplies, type Supply, type SupplyCategory } from "@/hooks/useSupplies";
import { categoryColors, categoryLabels, supplyHolderId } from "@/lib/supplies";
import { useMembers } from "@/hooks/useMembers";
import { useAuth } from "@/hooks/useAuth";

const allCategories: SupplyCategory[] = ["Water", "Food", "Medicine", "Energy", "Tools", "Communications", "Other"];

const catLabel = (c: string) => categoryLabels[c] ?? c;

/** Below this share of what's needed, an item counts as running low and shows in red. */
const LOW_STOCK_PERCENT = 25;

function sliderColor(percent: number) {
  if (percent >= 100) return "bg-safe";
  if (percent >= 50) return "bg-primary";
  if (percent >= LOW_STOCK_PERCENT) return "bg-warning";
  return "bg-critical";
}

/**
 * The slider only previews the new amount. Nothing is saved until the person taps OK,
 * so a stray swipe while scrolling can't change what the Knot sees.
 */
function ConfirmSlider({ item, onConfirm }: { item: Supply; onConfirm: (value: number) => void }) {
  const [draft, setDraft] = useState<number | null>(null);
  const pending = draft !== null && draft !== item.have;
  const shown = draft ?? item.have;
  const percent = item.need > 0 ? Math.round((shown / item.need) * 100) : 0;
  return (
    <div className="flex items-center gap-2 mt-2">
      <Slider
        value={[shown]}
        max={item.need}
        step={1}
        onValueChange={([val]) => setDraft(val)}
        className="py-1 flex-1"
        rangeClassName={sliderColor(percent)}
        aria-label={`How much ${item.name} you have`}
      />
      {pending && (
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[10px] font-mono text-muted-foreground w-8 text-right">{shown}</span>
          <button
            type="button"
            onClick={() => setDraft(null)}
            aria-label="Cancel change"
            className="h-6 w-6 rounded bg-secondary flex items-center justify-center text-muted-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => { onConfirm(shown); setDraft(null); }}
            className="h-6 px-2 rounded bg-primary text-black text-[11px] font-bold"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
}

export default function Insumos() {
  const { supplies, loading, addSupply, updateSupply, adjustHave, removeSupply } = useSupplies();
  const { members } = useMembers();
  const { user: authUser } = useAuth();
  const [filter, setFilter] = useState<string>("all");
  const [person, setPerson] = useState<string>("everyone");
  const [view, setView] = useState<"list" | "people">("list");
  const [newHolder, setNewHolder] = useState<string>("");
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNeedValue, setEditNeedValue] = useState("");
  const [editHaveId, setEditHaveId] = useState<string | null>(null);
  const [editHaveValue, setEditHaveValue] = useState("");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<SupplyCategory>("Tools");
  const [newNeed, setNewNeed] = useState("1");
  const [newUnit, setNewUnit] = useState("uds");

  // All "have" changes route through adjustHave as a delta, so concurrent
  // offline edits from different people compose correctly instead of
  // one overwriting the other when both come back online.
  const increment = (item: Supply) => adjustHave(item.id, 1);
  const decrement = (item: Supply) => adjustHave(item.id, -1);
  const setHave = (item: Supply, newValue: number) => {
    const clamped = Math.max(0, Math.min(newValue, item.need));
    adjustHave(item.id, clamped - item.have);
  };

  const toggleAcquired = (item: Supply) => {
    const nowAcquired = !item.acquired;
    updateSupply(item.id, { acquired: nowAcquired, have: nowAcquired ? item.need : item.have });
  };

  const startEditNeed = (item: Supply) => {
    setEditingId(item.id);
    setEditNeedValue(item.need.toString());
  };

  const saveEditNeed = (item: Supply) => {
    const val = parseInt(editNeedValue);
    if (val > 0) {
      updateSupply(item.id, { need: val, have: Math.min(item.have, val) });
    }
    setEditingId(null);
  };

  const startEditHave = (item: Supply) => {
    setEditHaveId(item.id);
    setEditHaveValue(item.have.toString());
  };

  const saveEditHave = (item: Supply) => {
    const val = parseInt(editHaveValue);
    if (!isNaN(val)) {
      setHave(item, val);
    }
    setEditHaveId(null);
  };

  const handleAddItem = async () => {
    if (!newName.trim()) return;
    await addSupply({
      name: newName.trim(),
      category: newCategory,
      need: parseInt(newNeed) || 1,
      unit: newUnit,
      holderId: newHolder || (person !== "everyone" ? person : authUser?.id) || null,
    });
    setNewName("");
    setNewNeed("1");
    setShowAdd(false);
  };

  const nameOf = useMemo(() => {
    const m = new Map(members.map(mb => [mb.user_id, mb.display_name]));
    return (id: string | null | undefined) => (id && m.get(id)) || "Not in Knot";
  }, [members]);

  const byCategory = filter === "all" ? supplies : supplies.filter(s => s.category === filter);
  const filtered = person === "everyone" ? byCategory : byCategory.filter(s => supplyHolderId(s) === person);

  // The progress bar follows whatever is selected: a category, a person, or both
  const totalItems = filtered.length;
  const completedItems = filtered.filter(s => s.have >= s.need).length;
  const overallPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  const pendingCount = totalItems - completedItems;
  const unitsNeeded = filtered.filter(s => s.have < s.need).reduce((acc, s) => acc + (s.need - s.have), 0);
  const scopeLabel = [filter === "all" ? null : catLabel(filter), person === "everyone" ? null : nameOf(person)]
    .filter(Boolean).join(" · ");

  // "By person" view: one block per member, in Knot order, then anyone no longer in the Knot
  const groups = useMemo(() => {
    const order = members.map(m => m.user_id);
    const map = new Map<string, Supply[]>();
    for (const s of filtered) {
      const h = supplyHolderId(s);
      map.set(h, [...(map.get(h) ?? []), s]);
    }
    const ids = [...order.filter(id => map.has(id)), ...[...map.keys()].filter(id => !order.includes(id))];
    return ids.map(id => ({ id, items: map.get(id)! }));
  }, [filtered, members]);

  const renderItem = (item: Supply) => {
    const percent = item.need > 0 ? Math.round((item.have / item.need) * 100) : 0;
    const missing = item.need - item.have;
    const isComplete = item.have >= item.need;
    const isOut = !item.acquired && item.need > 0 && item.have <= 0;
    const isLow = !item.acquired && !isComplete && percent < LOW_STOCK_PERCENT;

    return (
      <Card key={item.id} className="transition-all">
        <CardContent className="py-3 px-4 space-y-2">
          <div className="flex items-center gap-3">
            <button onClick={() => toggleAcquired(item)} className={cn("shrink-0 h-6 w-6 rounded-full border-2 flex items-center justify-center transition-all",
              item.acquired ? "bg-safe border-safe" : isComplete ? "border-safe" : "")}>
              {item.acquired && <Check className="h-3.5 w-3.5 text-primary-foreground" />}
            </button>

            <div className="flex-1 min-w-0">
              {/* Name, amount and the − + delete buttons share the top line */}
              <div className="flex items-center gap-2">

                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className={cn("text-sm font-heading font-semibold line-clamp-2 break-words leading-tight", item.acquired && "text-muted-foreground")}>
                    {item.name}
                  </span>
                  <span className={cn(
                    "text-[10px] px-1.5 py-0.5 rounded-full shrink-0",
                    categoryColors[item.category] || "bg-secondary text-secondary-foreground"
                  )}>
                    {catLabel(item.category)}
                  </span>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  {editHaveId === item.id ? (
                    <input
                      type="number"
                      value={editHaveValue}
                      onChange={e => setEditHaveValue(e.target.value)}
                      onBlur={() => saveEditHave(item)}
                      onKeyDown={e => e.key === "Enter" && saveEditHave(item)}
                      className="w-10 h-5 text-xs font-mono bg-secondary rounded px-1 text-foreground"
                      autoFocus
                    />
                  ) : (
                    <button onClick={() => startEditHave(item)} className={cn(
                      "text-xs font-mono hover:text-primary transition-colors",
                      isComplete ? "text-primary" : isLow ? "text-critical" : missing > 0 ? "text-warning" : "text-muted-foreground"
                    )}>
                      {item.have}
                    </button>
                  )}

                  <span className="text-xs font-mono text-muted-foreground">/</span>

                  {editingId === item.id ? (
                    <input
                      type="number"
                      value={editNeedValue}
                      onChange={e => setEditNeedValue(e.target.value)}
                      onBlur={() => saveEditNeed(item)}
                      onKeyDown={e => e.key === "Enter" && saveEditNeed(item)}
                      className="w-10 h-5 text-xs font-mono bg-secondary rounded px-1 text-foreground"
                      autoFocus
                    />
                  ) : (
                    <button onClick={() => startEditNeed(item)} className="text-xs font-mono text-muted-foreground hover:text-primary transition-all">
                      {item.need}
                    </button>
                  )}

                  <span className="text-xs font-mono text-muted-foreground">{item.unit}</span>
                  <Pencil className="h-2.5 w-2.5 text-muted-foreground ml-0.5" />
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => decrement(item)} className="h-7 w-7 rounded bg-secondary flex items-center justify-center hover:bg-accent transition-colors">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => increment(item)} className="h-7 w-7 rounded bg-secondary flex items-center justify-center hover:bg-accent transition-colors">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => removeSupply(item.id)} className="h-7 w-7 rounded bg-secondary flex items-center justify-center hover:bg-critical/20 text-muted-foreground hover:text-critical transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5 min-w-0">
                <span className="shrink-0">Has it:</span>
                <select
                  aria-label={`Who has ${item.name}`}
                  value={supplyHolderId(item)}
                  onChange={e => updateSupply(item.id, { holder_id: e.target.value === item.user_id ? null : e.target.value })}
                  className="bg-transparent font-semibold text-foreground underline decoration-dotted underline-offset-2 max-w-[8rem] truncate"
                >
                  {!members.some(m => m.user_id === supplyHolderId(item)) && (
                    <option value={supplyHolderId(item)}>{nameOf(supplyHolderId(item))}</option>
                  )}
                  {members.map(m => <option key={m.user_id} value={m.user_id}>{m.display_name}</option>)}
                </select>
                {supplyHolderId(item) !== item.user_id && <span className="truncate">· added by {nameOf(item.user_id)}</span>}
              </div>

              {/* Slider previews the amount; the change is saved only after OK */}
              <ConfirmSlider item={item} onConfirm={(val) => setHave(item, val)} />

              {isOut ? (
                <span className="text-[10px] font-semibold text-critical">
                  Out · {missing} {item.unit} missing
                </span>
              ) : isLow ? (
                <span className="text-[10px] font-semibold text-critical">
                  Running low · {missing} {item.unit} missing
                </span>
              ) : missing > 0 && !item.acquired ? (
                <span className="text-[10px] text-warning">
                  {missing} {item.unit} missing
                </span>
              ) : (
                <span className="text-[10px] text-safe">
                  Complete
                </span>
              )}
            </div>

          </div>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return <p className="text-center text-muted-foreground py-8">Loading supplies...</p>;
  }

  return (
    <div className="space-y-5">
      {/* Header Stats */}
      <section className="space-y-3">
        <Card className="">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="h-7 w-7 text-primary" />
                <span className={cn("font-heading font-bold", scopeLabel ? "text-base leading-tight" : "text-lg")}>{scopeLabel && <span className="text-primary">{scopeLabel.toUpperCase()} · </span>}{overallPercent}% COMPLETE</span>
              </div>
              <Badge className="bg-secondary text-white whitespace-nowrap shrink-0">{pendingCount} pending</Badge>
            </div>
            <Progress value={overallPercent} className="h-2" />
            <div className="flex justify-between text-xs text-foreground">
              <span>{completedItems} of {totalItems} items covered</span>
              <span>{unitsNeeded} units needed</span>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Category Filter */}
      <div className="grid grid-cols-4 gap-1.5">
        {["all", ...allCategories].map(cat => (
          <button key={cat} onClick={() => setFilter(cat)} className={cn("rounded-md text-xs font-semibold px-1 py-2 transition-all", filter === cat ? "bg-primary text-black" : "bg-secondary/70")}>
            {cat === "all" ? "All" : catLabel(cat)}
          </button>
        ))}
      </div>

      {/* Person Filter: Everyone, or pick one person from the "Who" list */}
      <div className="flex gap-1.5 items-center">
        <button onClick={() => setPerson("everyone")} className={cn("shrink-0 rounded-full text-xs font-semibold px-3 py-1.5 transition-all", person === "everyone" ? "bg-primary text-black" : "bg-secondary/70")}>
          Everyone
        </button>
        <label className={cn("relative shrink-0 rounded-full text-xs font-semibold pl-3 pr-2 py-1.5 transition-all flex items-center gap-1 max-w-[60%]", person !== "everyone" ? "bg-primary text-black" : "bg-secondary/70")}>
          <span className="truncate">{person === "everyone" ? "Who" : `${nameOf(person)}${person === authUser?.id ? " (you)" : ""}`}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          <select
            aria-label="Show supplies of one person"
            value={person === "everyone" ? "" : person}
            onChange={e => setPerson(e.target.value || "everyone")}
            className="absolute inset-0 opacity-0 cursor-pointer"
          >
            <option value="">Who…</option>
            {members.map(m => (
              <option key={m.user_id} value={m.user_id}>{m.display_name}{m.user_id === authUser?.id ? " (you)" : ""}</option>
            ))}
          </select>
        </label>
      </div>

      {/* View toggle */}
      <div className="flex justify-end gap-1">
        <button onClick={() => setView("list")} aria-label="List view" className={cn("flex items-center gap-1 rounded-md text-xs font-semibold px-2.5 py-1.5", view === "list" ? "bg-primary text-black" : "bg-secondary/70")}>
          <List className="h-3.5 w-3.5" /> List
        </button>
        <button onClick={() => setView("people")} aria-label="Group by person" className={cn("flex items-center gap-1 rounded-md text-xs font-semibold px-2.5 py-1.5", view === "people" ? "bg-primary text-black" : "bg-secondary/70")}>
          <Users className="h-3.5 w-3.5" /> By person
        </button>
      </div>

      {/* Supply List */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">{supplies.length === 0 ? "No supplies yet, add your first one below." : "Nothing here for this filter."}</p>
        )}
        {view === "list" ? filtered.map(renderItem) : groups.map(g => {
          const done = g.items.filter(s => s.have >= s.need).length;
          const pct = Math.round((done / g.items.length) * 100);
          return (
            <section key={g.id} className="space-y-2 pt-2">
              <div className="flex items-baseline justify-between border-b border-border pb-1">
                <h3 className="font-heading font-bold text-base">
                  {nameOf(g.id)}{g.id === authUser?.id ? " (you)" : ""}
                </h3>
                <span className="text-xs text-muted-foreground">{g.items.length} {g.items.length === 1 ? "item" : "items"} · {pct}% complete</span>
              </div>
              {g.items.map(renderItem)}
            </section>
          );
        })}
      </div>

      {/* Add Item */}
      {showAdd ? (
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm text-center">ADD SUPPLY</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Supply name" value={newName} onChange={e => setNewName(e.target.value)} className="bg-secondary" />
            <div className="grid grid-cols-3 gap-2">
              <select value={newCategory} onChange={e => setNewCategory(e.target.value as SupplyCategory)}
                className="rounded-md bg-secondary p-2 text-sm text-foreground">
                {allCategories.map(c => (
                  <option key={c} value={c}>{catLabel(c)}</option>
                ))}
              </select>
              <Input placeholder="Qty" type="number" value={newNeed} onChange={e => setNewNeed(e.target.value)} className="bg-secondary" />
              <Input placeholder="Unit" value={newUnit} onChange={e => setNewUnit(e.target.value)} className="bg-secondary" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground shrink-0">Who has it</span>
              <select value={newHolder || (person !== "everyone" ? person : authUser?.id) || ""} onChange={e => setNewHolder(e.target.value)}
                className="flex-1 rounded-md bg-secondary p-2 text-sm text-foreground">
                {members.map(m => (
                  <option key={m.user_id} value={m.user_id}>{m.display_name}{m.user_id === authUser?.id ? " (you)" : ""}</option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              <Button onClick={handleAddItem} className="flex-1 font-bold">
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
              <Button onClick={() => setShowAdd(false)} className="flex-1 bg-secondary text-white font-bold" >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Button onClick={() => { if (filter !== "all") setNewCategory(filter as SupplyCategory); setNewHolder(""); setShowAdd(true); }} variant="outline" className="w-full">
          <Plus className="h-4 w-4 mr-2" /> Add supply
        </Button>
      )}
    </div>
  );
}