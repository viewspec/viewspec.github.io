"use client"

import * as React from "react"

import { Calendar } from "../ui/calendar"

function CalendarDemo() {
  const [date, setDate] = React.useState<Date | undefined>(new Date())

  return (
    <Calendar
      mode="single"
      selected={date}
      onSelect={setDate}
      className="rounded-lg border"
      captionLayout="dropdown"
    />
  )
}

export const word = "Calendar";

export default function Screen() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <CalendarDemo />
    </div>
  )
}
