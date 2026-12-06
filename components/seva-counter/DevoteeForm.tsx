"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useDevoteeLookup } from "@/data-hooks/mutation-query/useSevaCounter"
import type { DevoteeInfo } from "@/data-hooks/requests/seva-counter"

const schema = z.object({
  phone: z
    .string()
    .regex(/^\d{10}$/, "10 अंकों का मोबाइल नंबर दें"),
  name: z
    .string()
    .min(2, "भक्त का नाम दें"),
  gotra: z.string().optional(),
  address: z.string().optional(),
  email: z
    .string()
    .email("सही ईमेल दें")
    .or(z.literal(""))
    .optional(),
})

type FormData = z.infer<typeof schema>

interface DevoteeFormProps {
  devotee: DevoteeInfo | null
  onSubmit: (devotee: DevoteeInfo) => void
  onBack: () => void
}

export default function DevoteeForm({
  devotee,
  onSubmit,
  onBack,
}: DevoteeFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      phone: devotee?.phone || "",
      name: devotee?.name || "",
      gotra: devotee?.gotra || "",
      address: devotee?.address || "",
      email: devotee?.email || "",
    },
  })

  const phone = watch("phone")
  const [lookedUp, setLookedUp] = useState(false)
  const { data: foundDevotee, isFetching } = useDevoteeLookup(phone)

  useEffect(() => {
    if (foundDevotee && !lookedUp) {
      setValue("name", foundDevotee.name || "")
      setValue("gotra", foundDevotee.gotra || "")
      setValue("address", foundDevotee.address || "")
      setValue("email", foundDevotee.email || "")
      setLookedUp(true)
    }
  }, [foundDevotee, lookedUp, setValue])

  useEffect(() => {
    if (phone.replace(/\D/g, "").length < 10) {
      setLookedUp(false)
    }
  }, [phone])

  const onFormSubmit = (data: FormData) => {
    onSubmit({
      name: data.name,
      phone: data.phone,
      email: data.email || "",
      gotra: data.gotra || "",
      address: data.address || "",
    })
  }

  return (
    <div className="flex justify-center py-6 px-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl text-orange-700">
            भक्त की जानकारी
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">
                मोबाइल नंबर <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10 अंकों का मोबाइल नंबर"
                  className="min-h-[44px]"
                  {...register("phone")}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "")
                    setValue("phone", val)
                  }}
                />
                {isFetching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
                )}
              </div>
              {errors.phone && (
                <p className="text-sm text-destructive">{errors.phone.message}</p>
              )}
              {phone.length === 10 && !isFetching && foundDevotee && (
                <Badge className="bg-green-100 text-green-700">
                  भक्त मिले
                </Badge>
              )}
              {phone.length === 10 && !isFetching && !foundDevotee && (
                <Badge variant="secondary">नए भक्त</Badge>
              )}
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">
                भक्त का नाम <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder="पूरा नाम"
                className="min-h-[44px]"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            {/* Gotra */}
            <div className="space-y-2">
              <Label htmlFor="gotra">गोत्र</Label>
              <Input
                id="gotra"
                placeholder="गोत्र (वैकल्पिक)"
                className="min-h-[44px]"
                {...register("gotra")}
              />
            </div>

            {/* Address */}
            <div className="space-y-2">
              <Label htmlFor="address">पता</Label>
              <Input
                id="address"
                placeholder="पता (वैकल्पिक)"
                className="min-h-[44px]"
                {...register("address")}
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">ईमेल</Label>
              <Input
                id="email"
                type="email"
                placeholder="ईमेल (वैकल्पिक)"
                className="min-h-[44px]"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] flex-1"
                onClick={onBack}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                पीछे जाएं
              </Button>
              <Button
                type="submit"
                className="min-h-[44px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white"
              >
                आगे बढ़ें
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
