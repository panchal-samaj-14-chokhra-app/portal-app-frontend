"use client"
import { useReducer, useEffect, useCallback } from "react"
import { toast } from "sonner"
import { Check } from "lucide-react"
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

// ── Step indicator ───────────────────────────────────────────────────────────

const STEPS: { key: Step; label: string }[] = [
  { key: "SELECT_SERVICES", label: "सेवा चुनें" },
  { key: "DEVOTEE_DETAILS", label: "भक्त विवरण" },
  { key: "PAYMENT", label: "भुगतान" },
  { key: "CONFIRMATION", label: "पुष्टि" },
]

function StepIndicator({ current }: { current: Step }) {
  const currentIdx = STEPS.findIndex((s) => s.key === current)
  return (
    <div className="flex items-center justify-center gap-0 py-4 px-4 print:hidden">
      {STEPS.map((step, i) => {
        const done = i < currentIdx
        const active = i === currentIdx
        return (
          <div key={step.key} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                  done
                    ? "bg-green-500 text-white"
                    : active
                      ? "bg-orange-500 text-white"
                      : "bg-gray-200 text-gray-500"
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={`mt-1 text-[10px] sm:text-xs font-medium ${
                  active ? "text-orange-600" : "text-gray-400"
                }`}
              >
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div
                className={`mx-1 sm:mx-2 h-0.5 w-6 sm:w-12 ${
                  i < currentIdx ? "bg-green-400" : "bg-gray-200"
                }`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────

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

  // Persist cart to sessionStorage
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
    } catch (err: any) {
      toast.error(err.message || "बुकिंग बनाने में त्रुटि हुई")
    }
  }

  const handleNewBooking = () => {
    dispatch({ type: "RESET" })
    sessionStorage.removeItem(CART_STORAGE_KEY)
  }

  return (
    <div className="flex h-full flex-col">
      <StepIndicator current={state.step} />

      <div className="flex-1 overflow-auto">
        {state.step === "SELECT_SERVICES" && (
          <div className="flex h-full flex-col lg:flex-row">
            <div className="flex-1 overflow-auto p-3 sm:p-4">
              <ServiceGrid onAddToCart={handleAddToCart} />
            </div>
            {state.cart.length > 0 && (
              <div className="lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l bg-white">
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
    </div>
  )
}
