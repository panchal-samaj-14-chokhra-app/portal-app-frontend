"use client"

import { ShoppingCart, Plus, Minus, X, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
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
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 shadow-sm shadow-orange-200">
            <ShoppingCart className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-base text-gray-900">कार्ट</span>
          {cart.length > 0 && (
            <Badge className="bg-orange-500 text-white rounded-full text-xs px-2">
              {cart.length}
            </Badge>
          )}
        </div>
        {cart.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg min-h-[36px] text-xs"
            onClick={onClear}
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            सभी हटाएं
          </Button>
        )}
      </div>

      {/* Items */}
      {cart.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-3 p-6">
          <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center">
            <ShoppingCart className="w-8 h-8 text-gray-300" />
          </div>
          <p className="text-sm">कार्ट खाली है</p>
        </div>
      ) : (
        <ScrollArea className="flex-1">
          <div className="p-3 space-y-2">
            {cart.map((item, index) => {
              const unitPrice = Number(item.service.price)
              const lineTotal = unitPrice * item.quantity
              return (
                <div
                  key={`${item.service.name}-${index}`}
                  className="bg-gray-50/80 rounded-xl p-3 space-y-2 border border-gray-100 hover:border-orange-100 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm leading-tight truncate text-gray-900">
                        {item.service.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        ₹{fmt.format(unitPrice)} प्रति
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg shrink-0"
                      onClick={() => onRemove(index)}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 rounded-lg border-gray-200 hover:border-orange-300 hover:bg-orange-50"
                        onClick={() =>
                          onUpdateQuantity(index, Math.max(1, item.quantity - 1))
                        }
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </Button>
                      <span className="w-10 text-center font-bold text-base text-gray-900">
                        {item.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 rounded-lg border-gray-200 hover:border-orange-300 hover:bg-orange-50"
                        onClick={() =>
                          onUpdateQuantity(index, item.quantity + 1)
                        }
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    <span className="font-bold text-orange-600">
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
      <div className="border-t border-gray-100 p-4 space-y-3 bg-gradient-to-t from-orange-50/30 to-white">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-600">कुल राशि</span>
          <span className="text-xl font-bold text-orange-600">
            ₹{fmt.format(total)}
          </span>
        </div>
        <Button
          className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-base shadow-md shadow-orange-200/50 transition-all duration-200"
          disabled={cart.length === 0}
          onClick={onProceed}
        >
          आगे बढ़ें
        </Button>
      </div>
    </div>
  )
}
