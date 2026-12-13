"use client"
import { useReducer, useEffect, useCallback } from "react"
import { toast } from "sonner"
import { classifyErrorTitle } from "./ApiErrorCard"
import { useCreateBooking } from "@/data-hooks/mutation-query/useSevaCounter"
import type { SevaService, DevoteeInfo, SevaBooking } from "@/data-hooks/requests/seva-counter"
import ServiceGrid from "./ServiceGrid"
import CartPanel from "./CartPanel"
import DevoteeForm from "./DevoteeForm"
import PaymentForm from "./PaymentForm"
import BookingConfirmation from "./BookingConfirmation"

// ── Types ────────────────────────────────────────────────────────────────────

type Step = "SELECT_SERVICES" | "DEVOTEE_DETAILS" | "PAYMENT" | "CONFIRMATION"

export type CartItem = {
  service: SevaService
  quantity: number
}

type State = {
  step: Step
  cart: CartItem[]
  devotee: DevoteeInfo | null
  serviceDate: string
  paymentMethod: string
  paymentStatus: string
  transactionRef: string
  confirmedBooking: SevaBooking | null
}

type Action =
  | { type: "ADD_TO_CART"; service: SevaService }
  | { type: "REMOVE_FROM_CART"; index: number }
  | { type: "UPDATE_QUANTITY"; index: number; quantity: number }
  | { type: "CLEAR_CART" }
  | { type: "SET_DEVOTEE"; devotee: DevoteeInfo }
  | {
      type: "SET_PAYMENT"
      paymentMethod: string
      paymentStatus: string
      transactionRef: string
    }
  | { type: "SET_CONFIRMED_BOOKING"; booking: SevaBooking }
  | { type: "GO_TO_STEP"; step: Step }
  | { type: "RESET" }

// ── Reducer ──────────────────────────────────────────────────────────────────

const initialState: State = {
  step: "SELECT_SERVICES",
  cart: [],
  devotee: null,
  serviceDate: "",
  paymentMethod: "",
  paymentStatus: "PAID",
  transactionRef: "",
  confirmedBooking: null,
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "ADD_TO_CART": {
      const existing = state.cart.findIndex(
        (c) => c.service.name === action.service.name
      )
      if (existing >= 0) {
        const cart = [...state.cart]
        cart[existing] = {
          ...cart[existing],
          quantity: cart[existing].quantity + 1,
        }
        return { ...state, cart }
      }
      return {
        ...state,
        cart: [...state.cart, { service: action.service, quantity: 1 }],
      }
    }
    case "REMOVE_FROM_CART": {
      const cart = state.cart.filter((_, i) => i !== action.index)
      return { ...state, cart }
    }
    case "UPDATE_QUANTITY": {
      if (action.quantity < 1) {
        return {
          ...state,
          cart: state.cart.filter((_, i) => i !== action.index),
        }
      }
      const cart = [...state.cart]
      cart[action.index] = { ...cart[action.index], quantity: action.quantity }
      return { ...state, cart }
    }
    case "CLEAR_CART":
      return { ...state, cart: [] }
    case "SET_DEVOTEE":
      return { ...state, devotee: action.devotee }
    case "SET_PAYMENT":
      return {
        ...state,
        paymentMethod: action.paymentMethod,
        paymentStatus: action.paymentStatus,
        transactionRef: action.transactionRef,
      }
    case "SET_CONFIRMED_BOOKING":
      return { ...state, confirmedBooking: action.booking, step: "CONFIRMATION" }
    case "GO_TO_STEP":
      return { ...state, step: action.step }
    case "RESET":
      return { ...initialState }
    default:
      return state
  }
}

// ── Main component ───────────────────────────────────────────────────────────

const APP_VERSION = "1.0.0"
const CART_STORAGE_KEY = "seva-counter-cart"

export default function NewBookingFlow() {
  const [state, dispatch] = useReducer(reducer, initialState, (init) => {
    if (typeof window === "undefined") return init
    try {
      const stored = sessionStorage.getItem(CART_STORAGE_KEY)
      if (stored) {
        const cart = JSON.parse(stored) as CartItem[]
        if (Array.isArray(cart) && cart.length > 0) {
          return { ...init, cart }
        }
      }
    } catch {}
    return init
  })

  const createBooking = useCreateBooking()

  useEffect(() => {
    try {
      sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart))
    } catch {}
  }, [state.cart])

  const total = state.cart.reduce(
    (sum, item) => sum + Number(item.service.price) * item.quantity,
    0
  )

  const handleAddToCart = useCallback((service: SevaService) => {
    dispatch({ type: "ADD_TO_CART", service })
  }, [])

  const handleUpdateQuantity = useCallback(
    (index: number, quantity: number) => {
      dispatch({ type: "UPDATE_QUANTITY", index, quantity })
    },
    []
  )

  const handleRemove = useCallback((index: number) => {
    dispatch({ type: "REMOVE_FROM_CART", index })
  }, [])

  const handleClearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" })
  }, [])

  const handleProceedToDevotee = () => {
    if (state.cart.length === 0) {
      toast.error("कृपया कम से कम एक सेवा चुनें")
      return
    }
    dispatch({ type: "GO_TO_STEP", step: "DEVOTEE_DETAILS" })
  }

  const handleDevoteeSubmit = (devotee: DevoteeInfo) => {
    dispatch({ type: "SET_DEVOTEE", devotee })
    dispatch({ type: "GO_TO_STEP", step: "PAYMENT" })
  }

  const handlePaymentSubmit = async (data: {
    paymentMethod: string
    paymentStatus: string
    transactionRef: string
  }) => {
    dispatch({
      type: "SET_PAYMENT",
      paymentMethod: data.paymentMethod,
      paymentStatus: data.paymentStatus,
      transactionRef: data.transactionRef,
    })

    try {
      const booking = await createBooking.mutateAsync({
        customer: state.devotee!,
        items: state.cart.map((c) => ({
          name: c.service.name,
          price: Number(c.service.price),
          quantity: c.quantity,
        })),
        serviceDate: state.serviceDate || undefined,
        paymentMethod: data.paymentMethod,
        paymentStatus: data.paymentStatus,
        transactionRef: data.transactionRef || undefined,
      })
      dispatch({ type: "SET_CONFIRMED_BOOKING", booking })
      sessionStorage.removeItem(CART_STORAGE_KEY)
      toast.success("बुकिंग सफलतापूर्वक बनाई गई!")
    } catch (err: unknown) {
      toast.error(classifyErrorTitle(err), { description: (err as any)?.message || "बुकिंग बनाने में त्रुटि हुई" })
    }
  }

  const handleNewBooking = () => {
    dispatch({ type: "RESET" })
    sessionStorage.removeItem(CART_STORAGE_KEY)
  }

  return (
    <div className="flex h-full flex-col bg-gradient-to-br from-orange-50/60 via-white to-amber-50/40">
      <div className="flex-1 overflow-auto">
        {state.step === "SELECT_SERVICES" && (
          <div className="flex h-full flex-col lg:flex-row">
            <div className="flex-1 overflow-auto p-4 sm:p-5">
              <ServiceGrid onAddToCart={handleAddToCart} />
            </div>
            {state.cart.length > 0 && (
              <div className="lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-gray-100 bg-white shadow-sm">
                <CartPanel
                  cart={state.cart}
                  onUpdateQuantity={handleUpdateQuantity}
                  onRemove={handleRemove}
                  onClear={handleClearCart}
                  total={total}
                  onProceed={handleProceedToDevotee}
                />
              </div>
            )}
          </div>
        )}

        {state.step === "DEVOTEE_DETAILS" && (
          <div className="mx-auto max-w-2xl p-4 sm:p-6">
            <DevoteeForm
              devotee={state.devotee}
              onSubmit={handleDevoteeSubmit}
              onBack={() =>
                dispatch({ type: "GO_TO_STEP", step: "SELECT_SERVICES" })
              }
            />
          </div>
        )}

        {state.step === "PAYMENT" && (
          <div className="mx-auto max-w-2xl p-4 sm:p-6">
            <PaymentForm
              total={total}
              onSubmit={handlePaymentSubmit}
              onBack={() =>
                dispatch({ type: "GO_TO_STEP", step: "DEVOTEE_DETAILS" })
              }
              isSubmitting={createBooking.isPending}
              customerName={state.devotee?.name}
              customerPhone={state.devotee?.phone}
              customerEmail={state.devotee?.email}
            />
          </div>
        )}

        {state.step === "CONFIRMATION" && state.confirmedBooking && (
          <div className="mx-auto max-w-3xl p-4 sm:p-6">
            <BookingConfirmation
              booking={state.confirmedBooking}
              onNewBooking={handleNewBooking}
            />
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-100 bg-white/80 backdrop-blur-sm py-2 px-4 text-center">
        <p className="text-xs text-gray-400">
          Mandir Seva Counter | v{APP_VERSION}
        </p>
        <p className="text-[10px] text-gray-300 mt-0.5">
          Powered by PlaceGo.online
        </p>
      </div>
    </div>
  )
}
