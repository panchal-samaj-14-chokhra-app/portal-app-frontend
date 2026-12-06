"use client"

import { ShoppingCart, Plus, Minus, X, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import type { SevaService } from "@/data-hooks/requests/seva-counter"

const fmt = new Intl.NumberFormat("hi-IN")

export interface CartItem {
  service: SevaService
  quantity: number
}

interface CartPanelProps {
  cart: CartItem[]
  onUpdateQuantity: (index: number, qty: number) => void
  onRemove: (index: number) => void
  onClear: () => void
  total: number
  onProceed: () => void
}

export default function CartPanel({
  cart,
  onUpdateQuantity,
  onRemove,
  onClear,
  total,
  onProceed,
}: CartPanelProps) {
  return (
    <div className="flex flex-col h-full bg-white border-l">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-5 h-5 text-orange-600" />
          <span className="font-semibold text-lg">कार्ट</span>
          {cart.length > 0 && (
            <Badge className="bg-orange-500 text-white">{cart.length}</Badge>
          )}
        </div>
        {cart.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive min-h-[44px]"
            onClick={onClear}
          >
            <Trash2 className="w-4 h-4 mr-1" />
            सभी हटाएं
          </Button>
        )}
      </div>

      {/* Items */}
      {cart.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-3">
          <ShoppingCart className="w-12 h-12 opacity-30" />
          <p>कार्ट खाली है</p>
        </div>
      ) : (
        <ScrollArea className="flex-1">
          <div className="p-3 space-y-3">
            {cart.map((item, index) => {
              const unitPrice = Number(item.service.price)
              const lineTotal = unitPrice * item.quantity
              return (
                <div
                  key={`${item.service.name}-${index}`}
                  className="bg-gray-50 rounded-lg p-3 space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm leading-tight truncate">
                        {item.service.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        ₹{fmt.format(unitPrice)} प्रति
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive shrink-0"
                      onClick={() => onRemove(index)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="min-h-[44px] min-w-[44px]"
                        onClick={() =>
                          onUpdateQuantity(index, Math.max(1, item.quantity - 1))
                        }
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="w-10 text-center font-semibold text-lg">
                        {item.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="min-h-[44px] min-w-[44px]"
                        onClick={() =>
                          onUpdateQuantity(index, item.quantity + 1)
                        }
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    <span className="font-semibold text-orange-700">
                      ₹{fmt.format(lineTotal)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      )}

      {/* Footer */}
      <div className="border-t p-4 space-y-3">
        <Separator />
        <div className="flex items-center justify-between">
          <span className="text-base font-medium">कुल राशि</span>
          <span className="text-xl font-bold text-orange-700">
            ₹{fmt.format(total)}
          </span>
        </div>
        <Button
          className="w-full min-h-[48px] bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold text-base"
          disabled={cart.length === 0}
          onClick={onProceed}
        >
          आगे बढ़ें
        </Button>
      </div>
    </div>
  )
}
