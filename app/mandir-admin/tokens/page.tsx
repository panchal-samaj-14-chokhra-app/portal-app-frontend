"use client"

import { useState } from "react"
import { toast } from "sonner"
import {
  Ticket, Plus, Pencil, User, Phone, Loader2, Trash2, ToggleLeft, ToggleRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  useTokenTypes, useCreateTokenType, useUpdateTokenType,
  usePujaris, useCreatePujari, useUpdatePujari,
} from "@/data-hooks/mutation-query/useToken"
import type { TokenType, TokenFieldDef, Pujari } from "@/data-hooks/requests/token"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(n)

export default function AdminTokensPage() {
  const [tab, setTab] = useState<"types" | "pujaris">("types")

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700 flex items-center gap-2">
        <Ticket className="h-6 w-6" /> टोकन प्रबंधन
      </h1>

      <div className="flex gap-2">
        <Button
          variant={tab === "types" ? "default" : "outline"}
          onClick={() => setTab("types")}
          className={tab === "types" ? "bg-orange-500 hover:bg-orange-600 text-white" : ""}
        >
          <Ticket className="h-4 w-4 mr-2" /> टोकन प्रकार
        </Button>
        <Button
          variant={tab === "pujaris" ? "default" : "outline"}
          onClick={() => setTab("pujaris")}
          className={tab === "pujaris" ? "bg-orange-500 hover:bg-orange-600 text-white" : ""}
        >
          <User className="h-4 w-4 mr-2" /> पुजारी
        </Button>
      </div>

      {tab === "types" ? <TokenTypesTab /> : <PujarisTab />}
    </div>
  )
}

// ── Token Types Tab ──

function TokenTypesTab() {
  const { data: types, isLoading } = useTokenTypes()
  const createMut = useCreateTokenType()
  const updateMut = useUpdateTokenType()
  const [editing, setEditing] = useState<TokenType | null>(null)
  const [showForm, setShowForm] = useState(false)

  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [defaultPrice, setDefaultPrice] = useState("")
  const [fields, setFields] = useState<TokenFieldDef[]>([])

  const openNew = () => {
    setName(""); setDescription(""); setDefaultPrice(""); setFields([])
    setEditing(null); setShowForm(true)
  }

  const openEdit = (t: TokenType) => {
    setName(t.name); setDescription(t.description || ""); setDefaultPrice(String(t.defaultPrice))
    setFields(t.fields || []); setEditing(t); setShowForm(true)
  }

  const handleSave = async () => {
    if (!name.trim()) return toast.error("नाम दें")
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, name, description, defaultPrice: parseInt(defaultPrice, 10) || 0, fields })
        toast.success("अपडेट हो गया")
      } else {
        await createMut.mutateAsync({ name, description, defaultPrice: parseInt(defaultPrice, 10) || 0, fields })
        toast.success("टोकन प्रकार बन गया")
      }
      setShowForm(false)
    } catch (err: any) {
      toast.error(err.message || "त्रुटि")
    }
  }

  const toggleActive = async (t: TokenType) => {
    try {
      await updateMut.mutateAsync({ id: t.id, isActive: !t.isActive })
      toast.success(t.isActive ? "निष्क्रिय किया" : "सक्रिय किया")
    } catch (err: any) { toast.error(err.message) }
  }

  const addField = () => setFields([...fields, { key: `field_${Date.now()}`, label: "", type: "text", required: false }])

  const updateField = (idx: number, patch: Partial<TokenFieldDef>) => {
    const updated = [...fields]
    updated[idx] = { ...updated[idx], ...patch }
    if (patch.label && (!updated[idx].key || updated[idx].key.startsWith("field_"))) {
      updated[idx].key = patch.label.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "")
    }
    setFields(updated)
  }

  const removeField = (idx: number) => setFields(fields.filter((_, i) => i !== idx))

  return (
    <>
      <div className="flex justify-between items-center">
        <p className="text-muted-foreground text-sm">{types?.length || 0} प्रकार</p>
        <Button onClick={openNew} className="bg-orange-500 hover:bg-orange-600 text-white min-h-[44px]">
          <Plus className="h-4 w-4 mr-2" /> नया प्रकार
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-orange-500" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(types || []).map((t) => (
            <Card key={t.id} className={!t.isActive ? "opacity-60" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-lg">{t.name}</p>
                    {t.description && <p className="text-sm text-muted-foreground">{t.description}</p>}
                    <div className="flex gap-2 mt-2 flex-wrap">
                      <Badge className="bg-orange-100 text-orange-700 border-orange-300">₹{fmt(t.defaultPrice)}</Badge>
                      {(t.fields || []).length > 0 && (
                        <Badge variant="outline" className="text-xs">{t.fields.length} फ़ील्ड</Badge>
                      )}
                      <Badge variant={t.isActive ? "default" : "secondary"} className={t.isActive ? "bg-green-100 text-green-700" : ""}>
                        {t.isActive ? "सक्रिय" : "निष्क्रिय"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => toggleActive(t)}>
                      {t.isActive ? <ToggleRight className="h-4 w-4 text-green-600" /> : <ToggleLeft className="h-4 w-4 text-gray-400" />}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(t)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-orange-700">
              {editing ? "टोकन प्रकार संपादित करें" : "नया टोकन प्रकार"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>नाम *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="जैसे: कार पूजा" className="min-h-[44px]" />
            </div>
            <div className="space-y-1.5">
              <Label>विवरण</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="संक्षिप्त विवरण" rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label>डिफ़ॉल्ट राशि (₹)</Label>
              <Input type="number" inputMode="numeric" value={defaultPrice} onChange={(e) => setDefaultPrice(e.target.value)} className="min-h-[44px]" />
            </div>

            {/* Dynamic Fields Builder */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="font-semibold">अतिरिक्त फ़ील्ड</Label>
                <Button variant="outline" size="sm" onClick={addField} className="min-h-[36px]">
                  <Plus className="h-3 w-3 mr-1" /> फ़ील्ड जोड़ें
                </Button>
              </div>
              {fields.map((f, i) => (
                <div key={i} className="border rounded-lg p-3 space-y-2 bg-gray-50">
                  <div className="flex gap-2">
                    <Input
                      placeholder="फ़ील्ड का नाम (जैसे: गाड़ी नंबर)"
                      value={f.label}
                      onChange={(e) => updateField(i, { label: e.target.value })}
                      className="flex-1 min-h-[40px]"
                    />
                    <Select value={f.type} onValueChange={(v: any) => updateField(i, { type: v })}>
                      <SelectTrigger className="w-28 min-h-[40px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="text">टेक्स्ट</SelectItem>
                        <SelectItem value="number">नंबर</SelectItem>
                        <SelectItem value="select">चुनाव</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button variant="ghost" size="sm" onClick={() => removeField(i)} className="text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <Switch checked={f.required || false} onCheckedChange={(v) => updateField(i, { required: v })} />
                      अनिवार्य
                    </label>
                    {f.type === "select" && (
                      <Input
                        placeholder="विकल्प (कॉमा से अलग)"
                        value={(f.options || []).join(", ")}
                        onChange={(e) => updateField(i, { options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                        className="flex-1 min-h-[36px] text-sm"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>

            <Button
              className="w-full min-h-[48px] bg-orange-500 hover:bg-orange-600 text-white font-semibold"
              onClick={handleSave}
              disabled={createMut.isPending || updateMut.isPending}
            >
              {(createMut.isPending || updateMut.isPending) ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> सेव हो रहा है...</>
              ) : (
                "सेव करें"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ── Pujaris Tab ──

function PujarisTab() {
  const { data: pujaris, isLoading } = usePujaris()
  const createMut = useCreatePujari()
  const updateMut = useUpdatePujari()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Pujari | null>(null)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")

  const openNew = () => { setName(""); setPhone(""); setEditing(null); setShowForm(true) }

  const openEdit = (p: Pujari) => { setName(p.name); setPhone(p.phone || ""); setEditing(p); setShowForm(true) }

  const handleSave = async () => {
    if (!name.trim()) return toast.error("नाम दें")
    try {
      if (editing) {
        await updateMut.mutateAsync({ id: editing.id, name, phone })
        toast.success("अपडेट हो गया")
      } else {
        await createMut.mutateAsync({ name, phone })
        toast.success("पुजारी जोड़ दिया गया")
      }
      setShowForm(false)
    } catch (err: any) { toast.error(err.message || "त्रुटि") }
  }

  const toggleActive = async (p: Pujari) => {
    try {
      await updateMut.mutateAsync({ id: p.id, isActive: !p.isActive })
      toast.success(p.isActive ? "निष्क्रिय किया" : "सक्रिय किया")
    } catch (err: any) { toast.error(err.message) }
  }

  return (
    <>
      <div className="flex justify-between items-center">
        <p className="text-muted-foreground text-sm">{pujaris?.length || 0} पुजारी</p>
        <Button onClick={openNew} className="bg-orange-500 hover:bg-orange-600 text-white min-h-[44px]">
          <Plus className="h-4 w-4 mr-2" /> नया पुजारी
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-orange-500" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {(pujaris || []).map((p) => (
            <Card key={p.id} className={!p.isActive ? "opacity-60" : ""}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold">{p.name}</p>
                  {p.phone && <p className="text-sm text-muted-foreground">{p.phone}</p>}
                  <Badge variant={p.isActive ? "default" : "secondary"} className={`mt-1 text-xs ${p.isActive ? "bg-green-100 text-green-700" : ""}`}>
                    {p.isActive ? "सक्रिय" : "निष्क्रिय"}
                  </Badge>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => toggleActive(p)}>
                    {p.isActive ? <ToggleRight className="h-4 w-4 text-green-600" /> : <ToggleLeft className="h-4 w-4 text-gray-400" />}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(p)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-orange-700">
              {editing ? "पुजारी संपादित करें" : "नया पुजारी"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5"><User className="h-4 w-4" /> नाम *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="पुजारी का नाम" className="min-h-[44px]" />
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5"><Phone className="h-4 w-4" /> मोबाइल</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="मोबाइल नंबर" inputMode="numeric" className="min-h-[44px]" />
            </div>
            <Button
              className="w-full min-h-[48px] bg-orange-500 hover:bg-orange-600 text-white font-semibold"
              onClick={handleSave}
              disabled={createMut.isPending || updateMut.isPending}
            >
              {(createMut.isPending || updateMut.isPending) ? <Loader2 className="h-4 w-4 animate-spin" /> : "सेव करें"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
