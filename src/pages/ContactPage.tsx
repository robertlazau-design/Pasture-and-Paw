import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar as CalendarIcon, Clock, ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Mail, MapPin, Instagram, Leaf, Moon, Sparkles, Sun, Loader2, AlertCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { sendBookingEmail, TARGET_EMAIL } from '../services/emailService';
import { DAY_CARE, usd } from '../content/pricing';

const btnPrimary = "inline-flex items-center justify-center px-8 py-4 text-base font-bold rounded-2xl border-2 border-teal-900 bg-sage text-teal-900 shadow-[4px_4px_0px_0px_#0B3B3C] hover:shadow-[2px_2px_0px_0px_#0B3B3C] hover:translate-x-[2px] hover:translate-y-[2px] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed";

type ServiceType = 'farm' | 'training' | 'boarding' | 'daycare' | 'wellness' | 'general' | null;

// Training consultations are paused (Mak, Nov 2026), so training isn't in this list. The
// Training page's buttons open /contact?service=training, which skips the calendar and goes
// straight to a message form; the email to Mak is titled "Dog Training".
const serviceOptions = [
  {
    type: 'boarding' as ServiceType,
    icon: Moon,
    title: 'Farm Boarding',
    description: 'Schedule an overnight, extended, or recurring farm boarding stay for your dog.',
  },
  {
    type: 'daycare' as ServiceType,
    icon: Sun,
    title: 'Dog Day Care',
    description: `A day on the farm for your dog, ${usd(DAY_CARE)} a day per dog. Tell us which days you need.`,
  },
  {
    type: 'farm' as ServiceType,
    icon: Leaf,
    title: 'Farm Tour or Visit',
    description: 'Schedule a time to visit the farm, meet the animals, and pick up fresh goods.',
  },
  {
    type: 'wellness' as ServiceType,
    icon: Sparkles,
    title: 'Farm Day Experience',
    description: 'Book an unhurried full-day farm immersion for yourself, your family, or your team.',
  },
  {
    type: 'general' as ServiceType,
    icon: Mail,
    title: 'General Inquiry',
    description: 'Have a question about our farm or animals? Send us a note.',
  },
];

const serviceTitle = (type: ServiceType) =>
  type === 'training' ? 'Dog Training' : serviceOptions.find((s) => s.type === type)?.title || '';

export default function ContactPage() {
  const [searchParams] = useSearchParams();
  
  const [serviceType, setServiceType] = useState<ServiceType>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  // Boarding picks a stay (drop-off and pick-up days) instead of a time slot.
  const [dropOff, setDropOff] = useState<Date | null>(null);
  const [pickUp, setPickUp] = useState<Date | null>(null);
  const isBoarding = serviceType === 'boarding';
  // A message, not a booking: no calendar step.
  const isMessage = serviceType === 'general' || serviceType === 'training' || serviceType === 'daycare';
  const [bookingStep, setBookingStep] = useState<'service' | 'calendar' | 'form' | 'success'>('service');
  const cardRef = useRef<HTMLDivElement>(null);
  const isFirstStep = useRef(true);

  // On phones the next step can render below the fold; bring the card's top back into view.
  useEffect(() => {
    if (isFirstStep.current) {
      isFirstStep.current = false;
      return;
    }
    const card = cardRef.current;
    if (card && card.getBoundingClientRect().top < 0) {
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [bookingStep]);

  // Form input state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    groupSize: '',
    dogDetails: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const serviceParam = searchParams.get('service');
    if (serviceParam === 'training' || serviceParam === 'daycare') {
      setServiceType(serviceParam);
      setBookingStep('form');
    } else if (serviceParam === 'farm' || serviceParam === 'boarding' || serviceParam === 'wellness') {
      setServiceType(serviceParam as ServiceType);
      setBookingStep('calendar');
    }
  }, [searchParams]);

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  
  // Dummy available times
  const availableTimes = ["09:00 AM", "10:30 AM", "01:00 PM", "02:30 PM", "04:00 PM"];

  const handlePrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const isDateDisabled = (day: number) => {
    const dateToCheck = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return dateToCheck < today || dateToCheck.getDay() === 0 || dateToCheck.getDay() === 6;
  };

  const handleDateSelect = (day: number) => {
    if (isDateDisabled(day)) return;
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    if (isBoarding) {
      // First tap sets drop-off, the next later day sets pick-up; any other tap starts over.
      if (dropOff && !pickUp && date > dropOff) {
        setPickUp(date);
      } else {
        setDropOff(date);
        setPickUp(null);
      }
      return;
    }
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const sameDay = (a: Date | null, b: Date) =>
    !!a && a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  const nights = dropOff && pickUp ? Math.round((pickUp.getTime() - dropOff.getTime()) / 86400000) : 0;
  const shortDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const longDate = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const stayLabel = dropOff && pickUp
    ? `${shortDate(dropOff)} to ${shortDate(pickUp)} (${nights} ${nights === 1 ? 'night' : 'nights'})`
    : '';

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const formattedDate = selectedDate
      ? selectedDate.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      : undefined;

    const currentServiceTitle = serviceTitle(serviceType) || 'General Inquiry';

    const result = await sendBookingEmail({
      service: currentServiceTitle,
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      date: isBoarding ? undefined : formattedDate,
      time: isBoarding ? undefined : selectedTime || undefined,
      dropOff: isBoarding && dropOff ? longDate(dropOff) : undefined,
      pickUp: isBoarding && pickUp ? longDate(pickUp) : undefined,
      nights: isBoarding ? nights : undefined,
      dogDetails: formData.dogDetails || undefined,
      groupSize: formData.groupSize || undefined,
      message: formData.message,
    });

    setIsSubmitting(false);

    if (result.success) {
      setBookingStep('success');
    } else {
      setErrorMessage(
        result.message ||
          `We were unable to deliver your request automatically. Please try again or reach out directly at ${TARGET_EMAIL}.`
      );
    }
  };

  const handleServiceSelect = (type: ServiceType) => {
    setServiceType(type);
    setSelectedDate(null);
    setSelectedTime(null);
    setDropOff(null);
    setPickUp(null);
    if (type === 'general' || type === 'daycare') {
      setBookingStep('form');
    } else {
      setBookingStep('calendar');
    }
  };

  const getStepNumber = () => {
    if (bookingStep === 'service') return 1;
    if (bookingStep === 'calendar') return 2;
    if (bookingStep === 'form') return isMessage ? 2 : 3;
    return 3;
  };

  const getTotalSteps = () => {
    if (isMessage) return 2;
    return 3;
  };

  const renderCalendar = () => {
    const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => (
      <div key={`blank-${i}`} className="p-2 border border-teal-900/10 min-h-[44px]"></div>
    ));
    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const disabled = isDateDisabled(day);
      const cellDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const isSelected = isBoarding
        ? sameDay(dropOff, cellDate) || sameDay(pickUp, cellDate)
        : sameDay(selectedDate, cellDate);
      const inStay = isBoarding && !!dropOff && !!pickUp && cellDate > dropOff && cellDate < pickUp;
      
      return (
        <button
          key={`day-${day}`}
          type="button"
          disabled={disabled}
          onClick={() => handleDateSelect(day)}
          className={`p-2 sm:p-3 border border-teal-900/10 font-bold text-sm sm:text-base transition-all flex items-center justify-center min-h-[44px]
            ${disabled ? 'text-teal-900/20 cursor-not-allowed bg-cream/40' : 'text-teal-900 hover:bg-sage-light cursor-pointer bg-white'}
            ${inStay ? '!bg-sage-light' : ''}
            ${isSelected ? '!bg-sage !border-teal-900 text-teal-900 shadow-[2px_2px_0px_0px_#0B3B3C] scale-105 z-10' : ''}
          `}
        >
          {day}
        </button>
      );
    });

    return (
      <div className="bg-cream border-4 border-teal-900 rounded-[2rem] shadow-[8px_8px_0px_0px_#0B3B3C] overflow-hidden">
        <div className="flex justify-between items-center p-4 sm:p-5 bg-sage-light border-b-4 border-teal-900">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-2 hover:bg-sage rounded-xl transition-colors border-2 border-transparent hover:border-teal-900 cursor-pointer"
            aria-label="Previous Month"
          >
            <ChevronLeft className="w-5 h-5 text-teal-900" />
          </button>
          <h3 className="font-display font-bold text-lg sm:text-xl text-teal-900">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h3>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-2 hover:bg-sage rounded-xl transition-colors border-2 border-transparent hover:border-teal-900 cursor-pointer"
            aria-label="Next Month"
          >
            <ChevronRight className="w-5 h-5 text-teal-900" />
          </button>
        </div>
        <div className="grid grid-cols-7 text-center border-b-2 border-teal-900/20 bg-cream">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="py-2.5 font-bold text-teal-900/60 text-xs uppercase tracking-wider">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 bg-cream">
          {blanks}
          {days}
        </div>
      </div>
    );
  };

  const selectedServiceLabel = serviceTitle(serviceType);

  return (
    <div className="min-h-screen bg-cream pt-24 pb-24">

      {/* Hero Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-16">
        <motion.div
          initial={{ y: 20 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Link to="/" className="inline-flex items-center text-teal-900 font-bold hover:text-sage transition-colors py-3 -mt-3 mb-7">
            <ArrowLeft className="mr-2 h-5 w-5" />
            Back to Home
          </Link>
          <h1 className="font-display text-5xl md:text-7xl font-bold text-teal-900 mb-6">
            Let's Connect
          </h1>
          <p className="text-xl md:text-2xl text-teal-900/70 font-medium max-w-2xl mx-auto">
            Reach out to discuss training for your dog, schedule a farm visit, or ask about our heritage livestock.
          </p>
        </motion.div>
      </section>

      {/* Main Booking Flow */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-24">
        <motion.div
          initial={{ y: 30 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          {/* Step Indicator */}
          {bookingStep !== 'success' && (
            <div className="flex items-center justify-center gap-3 mb-10">
              {Array.from({ length: getTotalSteps() }, (_, i) => {
                const step = i + 1;
                const isActive = step === getStepNumber();
                const isCompleted = step < getStepNumber();
                return (
                  <React.Fragment key={step}>
                    <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold text-sm transition-all duration-300
                      ${isActive ? 'bg-sage border-teal-900 text-teal-900 shadow-[3px_3px_0px_0px_#0B3B3C] scale-110' : ''}
                      ${isCompleted ? 'bg-teal-900 border-teal-900 text-cream' : ''}
                      ${!isActive && !isCompleted ? 'bg-cream border-teal-900/30 text-teal-900/30' : ''}
                    `}>
                      {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : step}
                    </div>
                    {step < getTotalSteps() && (
                      <div className={`w-12 h-0.5 transition-colors duration-300 ${isCompleted ? 'bg-teal-900' : 'bg-teal-900/20'}`} />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Booking Card */}
          <div ref={cardRef} className="bg-white border-4 border-teal-900 rounded-[2rem] p-5 sm:p-8 md:p-12 shadow-[6px_6px_0px_0px_#0B3B3C] md:shadow-[12px_12px_0px_0px_#0B3B3C] scroll-mt-28">
            
            {/* Back Button */}
            {bookingStep !== 'service' && bookingStep !== 'success' && (
              <button onClick={() => {
                  if (bookingStep === 'form' && !isMessage) setBookingStep('calendar');
                  else { setBookingStep('service'); setServiceType(null); }
                }} 
                className="flex items-center text-teal-900 font-bold hover:text-sage transition-colors py-3 -mt-3 mb-5"
              >
                <ArrowLeft className="mr-2 h-5 w-5" />
                Back
              </button>
            )}

            {/* initial={false}: the first step is in the prerendered page fully visible;
                only moving between steps animates. */}
            <AnimatePresence mode="wait" initial={false}>
              {/* Step 1: Service Selection */}
              {bookingStep === 'service' && (
                <motion.div
                  key="service"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <h2 className="font-display font-bold text-3xl md:text-4xl text-teal-900 mb-3">What can we help with?</h2>
                  <p className="text-teal-900/60 font-medium mb-10">Select the service you're interested in to get started.</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {serviceOptions.map((option) => (
                      <button
                        key={option.type}
                        onClick={() => handleServiceSelect(option.type)}
                        className="flex items-start p-4 sm:p-6 rounded-2xl border-2 border-teal-900 bg-cream/40 hover:bg-sage-light hover:border-teal-900 transition-all text-left group shadow-[4px_4px_0px_0px_rgba(11,59,60,0.1)] hover:shadow-[4px_4px_0px_0px_#0B3B3C] hover:-translate-y-0.5"
                      >
                        <div className="p-3 bg-sage rounded-xl border-2 border-teal-900 mr-3 sm:mr-4 shrink-0 group-hover:scale-105 transition-transform">
                          <option.icon className="w-6 h-6 text-teal-900" />
                        </div>
                        <div>
                          <h3 className="font-display font-bold text-xl text-teal-900 mb-1">{option.title}</h3>
                          <p className="text-teal-900/70 text-sm leading-relaxed">{option.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Step 2: Calendar & Timeslot (for bookable services) */}
              {bookingStep === 'calendar' && (
                <motion.div
                  key="calendar"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <div className="inline-flex items-center gap-2 bg-sage-light text-teal-900 px-4 py-2 rounded-full border-2 border-teal-900/30 mb-6">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-bold text-sm">{selectedServiceLabel}</span>
                  </div>

                  <h2 className="font-display font-bold text-3xl text-teal-900 mb-2">{isBoarding ? 'Select Your Boarding Dates' : 'Select Date & Time'}</h2>
                  <p className="text-teal-900/60 font-medium mb-8">
                    {isBoarding
                      ? 'Tap your drop-off day, then your pick-up day. Drop-off and pick-up are on weekdays; weekends are reserved for farm chores.'
                      : 'Available dates are highlighted. Weekends are reserved for farm chores.'}
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8 items-start">
                    {/* Calendar Month View */}
                    <div className="lg:col-span-7">
                      {renderCalendar()}
                    </div>

                    {/* Boarding: the stay instead of time slots */}
                    {isBoarding ? (
                    <div className="lg:col-span-5 flex flex-col">
                      <h3 className="font-display font-bold text-xl text-teal-900 mb-4 flex items-center gap-2">
                        <Moon className="w-5 h-5" /> Your Stay
                      </h3>
                      <div className="flex flex-col gap-3">
                        {[
                          { label: 'Drop-off', date: dropOff, hint: 'Tap a day on the calendar' },
                          { label: 'Pick-up', date: pickUp, hint: dropOff ? 'Now tap your pick-up day' : 'Choose drop-off first' },
                        ].map(({ label, date, hint }) => (
                          <div
                            key={label}
                            className={`p-4 rounded-xl border-2 font-bold flex justify-between items-center
                              ${date ? 'bg-sage border-teal-900 text-teal-900 shadow-[3px_3px_0px_0px_#0B3B3C]' : 'bg-cream/40 border-dashed border-teal-900/30 text-teal-900/60'}`}
                          >
                            <span>{label}</span>
                            <span className={date ? '' : 'font-medium text-sm'}>{date ? shortDate(date) : hint}</span>
                          </div>
                        ))}
                        {nights > 0 && (
                          <p className="text-teal-900 font-bold text-center mt-1">
                            {nights} {nights === 1 ? 'night' : 'nights'} on the farm
                          </p>
                        )}
                      </div>
                    </div>
                    ) : (
                    /* Time Slots */
                    <div className="lg:col-span-5 flex flex-col">
                      <h3 className="font-display font-bold text-xl text-teal-900 mb-4 flex items-center gap-2">
                        <Clock className="w-5 h-5" /> Available Times
                      </h3>

                      {!selectedDate ? (
                        <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-teal-900/20 rounded-2xl p-6 text-center text-teal-900/60">
                          <CalendarIcon className="w-8 h-8 mb-2 opacity-50" />
                          <p className="font-medium text-sm">Please select a date from the calendar first</p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3">
                          {availableTimes.map((time) => (
                            <button
                              key={time}
                              onClick={() => setSelectedTime(time)}
                              className={`p-4 rounded-xl border-2 font-bold text-left transition-all flex justify-between items-center
                                ${selectedTime === time 
                                  ? 'bg-sage border-teal-900 text-teal-900 shadow-[3px_3px_0px_0px_#0B3B3C] -translate-y-0.5' 
                                  : 'bg-cream/40 border-teal-900/30 text-teal-900 hover:bg-sage-light hover:border-teal-900'}`}
                            >
                              <span>{time}</span>
                              {selectedTime === time && <CheckCircle2 className="w-5 h-5 text-teal-900" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-4 border-t-2 border-teal-900/10">
                    <button
                      disabled={isBoarding ? !dropOff || !pickUp : !selectedDate || !selectedTime}
                      onClick={() => setBookingStep('form')}
                      className={btnPrimary}
                    >
                      Continue to Details
                      <ArrowRight className="ml-2 w-5 h-5" />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Contact Details & Form */}
              {bookingStep === 'form' && (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <div className="inline-flex items-center gap-2 bg-sage-light text-teal-900 px-4 py-2 rounded-full border-2 border-teal-900/30 mb-6">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-bold text-sm">{selectedServiceLabel}</span>
                  </div>

                  {/* Booking Summary Bar */}
                  {!isMessage && (isBoarding ? stayLabel : selectedDate && selectedTime) && (
                    <div className="mb-8 p-4 bg-sage-light border-2 border-teal-900 rounded-xl flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <CalendarIcon className="w-5 h-5 text-teal-900/60 shrink-0" />
                        <div>
                           <p className="font-medium text-teal-900">
                             {isBoarding
                               ? stayLabel
                               : `${selectedDate?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} at ${selectedTime}`}
                           </p>
                        </div>
                      </div>
                      <button onClick={() => setBookingStep('calendar')} className="text-teal-900 font-bold underline hover:text-teal-700 text-sm">Change</button>
                    </div>
                  )}

                  <h2 className="font-display font-bold text-3xl text-teal-900 mb-8">
                    {isMessage ? 'Send a Message' : 'Your Details'}
                  </h2>

                  <form onSubmit={handleFormSubmit} className="space-y-6">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block font-bold text-teal-900 mb-2 text-sm">Your Name</label>
                          <input
                            required
                            type="text"
                            name="name"
                            autoComplete="name"
                            value={formData.name}
                            onChange={handleInputChange}
                            placeholder="Full name"
                            className="w-full bg-cream border-2 border-teal-900/30 rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-sage focus:border-teal-900 transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-teal-900 mb-2 text-sm">Email Address</label>
                          <input
                            required
                            type="email"
                            name="email"
                            autoComplete="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            placeholder="you@email.com"
                            className="w-full bg-cream border-2 border-teal-900/30 rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-sage focus:border-teal-900 transition-colors"
                          />
                        </div>
                        
                        <div>
                          <label className="block font-bold text-teal-900 mb-2 text-sm">Phone Number</label>
                          <input
                            required
                            type="tel"
                            name="phone"
                            autoComplete="tel"
                            value={formData.phone}
                            onChange={handleInputChange}
                            placeholder="(555) 000-0000"
                            className="w-full bg-cream border-2 border-teal-900/30 rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-sage focus:border-teal-900 transition-colors"
                          />
                        </div>

                        {serviceType === 'wellness' && (
                          <div>
                            <label className="block font-bold text-teal-900 mb-2 text-sm">Group Size</label>
                            <select
                              required
                              name="groupSize"
                              value={formData.groupSize}
                              onChange={handleInputChange}
                              className="w-full bg-cream border-2 border-teal-900/30 rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-sage focus:border-teal-900 transition-colors"
                            >
                              <option value="">Select group size</option>
                              <option value="1">Individual (1 person)</option>
                              <option value="2-4">Small Group (2 to 4)</option>
                              <option value="5-8">Group (5 to 8)</option>
                              <option value="corporate">Corporate / Private Event</option>
                            </select>
                          </div>
                        )}

                        {(serviceType === 'training' || serviceType === 'boarding' || serviceType === 'daycare') && (
                          <div>
                            <label className="block font-bold text-teal-900 mb-2 text-sm">Dog's Name & Breed</label>
                            <input
                              required
                              type="text"
                              name="dogDetails"
                              value={formData.dogDetails}
                              onChange={handleInputChange}
                              placeholder="e.g. Luna, Golden Retriever"
                              className="w-full bg-cream border-2 border-teal-900/30 rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-sage focus:border-teal-900 transition-colors"
                            />
                          </div>
                        )}
                     </div>
                     <div>
                        <label className="block font-bold text-teal-900 mb-2 text-sm">
                          {serviceType === 'training'
                            ? 'What are your primary goals or concerns?'
                            : serviceType === 'daycare'
                            ? 'Which days do you need, and what should we know about your dog?'
                            : serviceType === 'boarding'
                            ? 'Tell us about your dog and any special needs'
                            : serviceType === 'wellness'
                            ? 'Any dietary restrictions or accessibility needs?'
                            : 'Message'}
                        </label>
                        <textarea
                          required
                          rows={4}
                          name="message"
                          value={formData.message}
                          onChange={handleInputChange}
                          placeholder="Tell us more about how we can help..."
                          className="w-full bg-cream border-2 border-teal-900/30 rounded-xl p-3.5 focus:outline-none focus:ring-2 focus:ring-sage focus:border-teal-900 transition-colors resize-none"
                        ></textarea>
                     </div>

                     {errorMessage && (
                       <div className="p-4 bg-red-50 border-2 border-red-300 rounded-xl text-red-900 text-sm font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                         <div className="flex items-center gap-2">
                           <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                           <span>{errorMessage}</span>
                         </div>
                         <a
                           href={`mailto:${TARGET_EMAIL}?subject=${encodeURIComponent(
                             `Inquiry: ${selectedServiceLabel}`
                           )}&body=${encodeURIComponent(
                             `Name: ${formData.name}\nEmail: ${formData.email}\nPhone: ${formData.phone}\nService: ${selectedServiceLabel}\n${isBoarding ? `Stay: ${stayLabel || 'N/A'}` : `Date: ${selectedDate?.toLocaleDateString() || 'N/A'}\nTime: ${selectedTime || 'N/A'}`}\n\nNotes:\n${formData.message}`
                           )}`}
                           className="underline font-bold text-red-900 hover:text-red-700 shrink-0"
                         >
                           Send via Email &rarr;
                         </a>
                       </div>
                     )}

                     <button
                       type="submit"
                       disabled={isSubmitting}
                       className={`${btnPrimary} w-full mt-2 flex items-center justify-center gap-2`}
                     >
                       {isSubmitting ? (
                         <>
                           <Loader2 className="w-5 h-5 animate-spin" />
                           <span>Sending Your Request...</span>
                         </>
                       ) : (
                         <>
                           <span>{isMessage ? 'Send Message' : 'Confirm Booking Request'}</span>
                           <ArrowRight className="w-5 h-5" />
                         </>
                       )}
                     </button>
                  </form>
                </motion.div>
              )}

              {/* Success */}
              {bookingStep === 'success' && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-16"
                >
                  <div className="w-24 h-24 bg-sage rounded-full flex items-center justify-center border-4 border-teal-900 mx-auto mb-8 shadow-[6px_6px_0px_0px_#0B3B3C]">
                    <CheckCircle2 className="w-12 h-12 text-teal-900" />
                  </div>
                  <h2 className="font-display text-4xl font-bold text-teal-900 mb-4">
                    {isMessage ? 'Message Sent!' : 'Booking Request Sent!'}
                  </h2>
                  <p className="text-xl text-teal-900/70 font-medium mb-4 max-w-md mx-auto">
                    {isMessage
                      ? "Thanks for reaching out! We've received your inquiry and will get back to you within 24 to 48 hours." 
                      : `We've received your request for ${isBoarding ? stayLabel : `${selectedDate?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} at ${selectedTime}`}. Our team has been notified and will follow up shortly.`}
                  </p>
                  <p className="text-sm text-teal-900/60 mb-10">
                    Requests are forwarded to <span className="font-bold text-teal-900">{TARGET_EMAIL}</span>.
                  </p>
                  <Link to="/" className={btnPrimary}>
                    Return to Home
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </motion.div>
      </section>

      {/* Contact Info Cards */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.a
            href={`mailto:${TARGET_EMAIL}`}
            data-reveal="up"
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
            whileHover={{ y: -4 }}
            className="bg-sage-light border-3 border-teal-900 p-6 rounded-2xl shadow-[6px_6px_0px_0px_#0B3B3C] hover:shadow-[3px_3px_0px_0px_#0B3B3C] hover:translate-x-[3px] hover:translate-y-[3px] transition-all group text-center"
          >
            <div className="w-12 h-12 bg-sage rounded-xl border-2 border-teal-900 flex items-center justify-center mx-auto mb-4">
              <Mail className="w-6 h-6 text-teal-900" />
            </div>
            <h3 className="font-bold text-teal-900 text-lg mb-1">Email Us</h3>
            <p className="text-teal-900/70 font-medium text-sm group-hover:text-teal-900 transition-colors">
              {TARGET_EMAIL}
            </p>
          </motion.a>

          <div
            data-reveal="up"
            className="bg-sage-light border-3 border-teal-900 p-6 rounded-2xl shadow-[6px_6px_0px_0px_#0B3B3C] text-center"
          >
            <div className="w-12 h-12 bg-sage rounded-xl border-2 border-teal-900 flex items-center justify-center mx-auto mb-4">
              <MapPin className="w-6 h-6 text-teal-900" />
            </div>
            <h3 className="font-bold text-teal-900 text-lg mb-1">Location</h3>
            <p className="text-teal-900/70 font-medium text-sm">
              Enumclaw, Washington<br />
              Serving greater King County
            </p>
            <p className="text-xs text-teal-900/50 mt-2 font-medium italic">*Visits by appointment only</p>
          </div>

          <motion.a
            href="https://www.instagram.com/pastureandpaw"
            target="_blank"
            rel="noopener noreferrer"
            data-reveal="up"
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
            whileHover={{ y: -4 }}
            className="bg-sage-light border-3 border-teal-900 p-6 rounded-2xl shadow-[6px_6px_0px_0px_#0B3B3C] hover:shadow-[3px_3px_0px_0px_#0B3B3C] hover:translate-x-[3px] hover:translate-y-[3px] transition-all group text-center"
          >
            <div className="w-12 h-12 bg-sage rounded-xl border-2 border-teal-900 flex items-center justify-center mx-auto mb-4">
              <Instagram className="w-6 h-6 text-teal-900" />
            </div>
            <h3 className="font-bold text-teal-900 text-lg mb-1">Follow Along</h3>
            <p className="text-teal-900/70 font-medium text-sm group-hover:text-teal-900 transition-colors">
              @pastureandpaw
            </p>
          </motion.a>
        </div>
      </section>

    </div>
  );
}
