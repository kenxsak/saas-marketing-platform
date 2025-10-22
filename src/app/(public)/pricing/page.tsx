
"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Star, Users, Bot, Mail, BarChartBig, Brain, TrendingUp, Menu, X, Loader2, Image, Zap } from 'lucide-react';
import { useCurrency } from '@/contexts/currency-context';
import Link from 'next/link';
import NextImage from 'next/image';
import { cn } from '@/lib/utils';
import type { Plan } from '@/types/saas';
import { getStoredPlans, getStoredFeatures } from '@/lib/saas-data';
import type { Feature } from '@/types/saas';
import placeholderImages from '@/app/lib/placeholder-images.json';


const AppFeatureList = [
    { icon: Users, title: 'CRM & Lead Management', description: 'Centralize your customer data and manage your sales pipeline efficiently.' },
    { icon: Brain, title: 'AI-Powered Content Creation', description: 'Generate high-quality social media posts, blog articles, and more in seconds.' },
    { icon: Mail, title: 'Multi-Channel Marketing', description: 'Automate your email and SMS campaigns to nurture leads and engage customers.' },
    { icon: BarChartBig, title: 'Advanced Analytics & Reporting', description: 'Get data-driven insights to track performance and optimize your strategy.' },
];

const benefits = [
    { title: "Increased Efficiency", description: "Automate repetitive tasks and free up valuable time for strategic initiatives.", icon: TrendingUp },
    { title: "Improved Lead Engagement", description: "Personalize your marketing efforts and nurture leads with targeted messaging.", icon: Users },
    { title: "Data-Driven Insights", description: "Track your performance with advanced analytics to optimize your campaigns.", icon: BarChartBig },
    { title: "Scalable Solution", description: "Grow your business with confidence, knowing that OmniFlow can adapt to your evolving needs.", icon: Brain }
];

const testimonials = [
    { quote: "OmniFlow has transformed our marketing efforts. We've seen a significant increase in lead generation and customer engagement.", name: 'Priya Sharma', company: 'Lead Strategist, MarketBoost', image: 'https://placehold.co/100x100.png' },
    { quote: "The AI-powered content creation tools have saved us countless hours. We can now produce high-quality content in a fraction of the time.", name: 'Ben Carter', company: 'Content Head, CreativeMinds', image: 'https://placehold.co/100x100.png' },
    { quote: "OmniFlow's integrated CRM and marketing automation features have streamlined our sales process and improved our conversion rates.", name: 'Aisha Khan', company: 'Sales Director, Innovate Inc.', image: 'https://placehold.co/100x100.png' },
];

export default function SalesPage() {
    const { currency, formatCurrency, convertFromUSD } = useCurrency();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [plans, setPlans] = useState<Plan[]>([]);
    const [allFeatures, setAllFeatures] = useState<Feature[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [convertedPrices, setConvertedPrices] = useState<{ [planId: string]: number }>({});
    const salesPageHeroImage = placeholderImages.salesPageHero;

    useEffect(() => {
        const fetchPlansAndFeatures = async () => {
            setIsLoading(true);
            const [storedPlans, storedFeatures] = await Promise.all([
                getStoredPlans(),
                getStoredFeatures()
            ]);
            const sortedPlans = storedPlans.sort((a, b) => a.priceMonthlyUSD - b.priceMonthlyUSD);
            setPlans(sortedPlans);
            setAllFeatures(storedFeatures);
            
            // Convert all prices to local currency
            const priceMap: { [planId: string]: number } = {};
            for (const plan of sortedPlans) {
                if (plan.priceMonthlyUSD > 0) {
                    priceMap[plan.id] = await convertFromUSD(plan.priceMonthlyUSD);
                }
            }
            setConvertedPrices(priceMap);
            setIsLoading(false);
        };
        fetchPlansAndFeatures();
    }, [currency, convertFromUSD]);

    const getPriceForPlan = (plan: Plan) => {
        if (plan.priceMonthlyUSD === 0) return 'Free';
        const convertedPrice = convertedPrices[plan.id] || plan.priceMonthlyUSD;
        return formatCurrency(convertedPrice);
    };

    const getFeatureName = (featureId: string) => {
        const feature = allFeatures.find(f => f.id === featureId);
        return feature ? feature.name : featureId.replace('feat_', '').replace(/_/g, ' ').replace(/(^\w{1})|(\s+\w{1})/g, letter => letter.toUpperCase());
    };
    
    return (
        <div className="bg-background text-foreground">
            {/* Header */}
            <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-sm border-b">
                <div className="container mx-auto px-4 h-16 flex items-center justify-between">
                    <Link href="#" className="flex items-center gap-2 font-bold text-xl text-primary">
                        <Bot className="h-7 w-7" />
                        OmniFlow
                    </Link>
                    <nav className="hidden md:flex gap-6 items-center">
                        <Link href="#features" className="text-sm font-medium hover:text-primary transition-colors">Features</Link>
                        <Link href="#pricing" className="text-sm font-medium hover:text-primary transition-colors">Pricing</Link>
                         <Link href="/login" className="text-sm font-medium text-primary hover:underline">Sign In</Link>
                         <Button asChild variant="accent"><Link href="/signup">Get Started Free</Link></Button>
                    </nav>
                     <div className="md:hidden">
                        <Button variant="ghost" size="icon" onClick={() => setIsMenuOpen(!isMenuOpen)}>
                            {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                            <span className="sr-only">Toggle menu</span>
                        </Button>
                    </div>
                </div>
                 {/* Mobile Menu */}
                <div className={cn("md:hidden", isMenuOpen ? "block" : "hidden")}>
                    <div className="container mx-auto px-4 pt-2 pb-4 space-y-3 border-t">
                        <Link href="#features" className="block text-base font-medium hover:text-primary transition-colors" onClick={() => setIsMenuOpen(false)}>Features</Link>
                        <Link href="#pricing" className="block text-base font-medium hover:text-primary transition-colors" onClick={() => setIsMenuOpen(false)}>Pricing</Link>
                        <Link href="/login" className="block text-base font-medium hover:text-primary transition-colors" onClick={() => setIsMenuOpen(false)}>Sign In</Link>
                        <Button asChild variant="accent" className="w-full"><Link href="/signup">Get Started Free</Link></Button>
                    </div>
                </div>
            </header>

            <main>
                {/* Hero Section */}
                <section className="text-center py-20 lg:py-28 px-4 bg-muted/30">
                    <div className="max-w-4xl mx-auto">
                        <Badge variant="outline" className="mb-4 text-primary border-primary">The Ultimate All-in-One Growth Platform</Badge>
                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground">
                            Stop Juggling Tools. Start Dominating Your Market.
                        </h1>
                        <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto">
                            OmniFlow integrates your CRM, AI-powered content creation, and multi-channel marketing into one seamless platform. Automate your workflow, engage more leads, and grow your business faster.
                        </p>
                        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
                            <Button size="lg" asChild variant="accent"><Link href="/signup">Start Your Free Trial</Link></Button>
                            <Button size="lg" variant="outline"><Link href="/#pricing">View Plans</Link></Button>
                        </div>
                        <div className="mt-12">
                            <NextImage 
                              src={salesPageHeroImage.src} 
                              width={salesPageHeroImage.width} 
                              height={salesPageHeroImage.height} 
                              alt={salesPageHeroImage.alt} 
                              className="rounded-lg shadow-2xl mx-auto" 
                              data-ai-hint={salesPageHeroImage['data-ai-hint']}
                            />
                        </div>
                    </div>
                </section>

                {/* Problem/Solution Section */}
                <section className="py-20 lg:py-24 px-4 text-center">
                     <div className="max-w-3xl mx-auto">
                        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                           Tired of Disconnected Tools and Wasted Time?
                        </h2>
                        <p className="mt-6 text-lg text-muted-foreground">
                           Managing multiple platforms is draining your resources and slowing your growth. OmniFlow provides a centralized solution, streamlining your operations and empowering your team to focus on what matters most: growing your business.
                        </p>
                    </div>
                </section>

                {/* Key Features Section */}
                <section id="features" className="py-20 lg:py-24 px-4 bg-muted/30">
                    <div className="max-w-7xl mx-auto">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                                Everything You Need to Scale, All in One Place
                            </h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                            {AppFeatureList.map((feature, index) => (
                                <div key={index} className="flex flex-col items-start text-left p-6 border rounded-lg bg-card hover:shadow-lg transition-shadow">
                                    <div className="p-3 bg-primary/10 rounded-full mb-4">
                                        <feature.icon className="h-7 w-7 text-primary" />
                                    </div>
                                    <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                                    <p className="text-muted-foreground">{feature.description}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                 {/* Benefits Section */}
                <section className="py-20 lg:py-24 px-4">
                    <div className="max-w-7xl mx-auto">
                         <div className="text-center mb-16">
                            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                                Unlock Unprecedented Growth with OmniFlow
                            </h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                            {benefits.map((benefit, index) => (
                                <div key={index} className="flex items-start gap-4">
                                    <div className="flex-shrink-0 p-3 bg-accent/10 rounded-full">
                                        <benefit.icon className="h-7 w-7 text-accent" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold">{benefit.title}</h3>
                                        <p className="mt-1 text-muted-foreground">{benefit.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Testimonials Section */}
                <section className="py-20 lg:py-24 px-4 bg-muted/30">
                    <div className="max-w-5xl mx-auto">
                        <div className="text-center mb-16">
                             <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                                Don't Just Take Our Word For It
                            </h2>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {testimonials.map((testimonial, index) => (
                                <Card key={index} className="flex flex-col justify-center items-center text-center p-6 bg-card">
                                    <NextImage src={testimonial.image} width={80} height={80} alt={testimonial.name} className="rounded-full mb-4" data-ai-hint="person portrait"/>
                                    <CardContent className="p-0">
                                        <p className="text-muted-foreground italic">&ldquo;{testimonial.quote}&rdquo;</p>
                                    </CardContent>
                                    <CardFooter className="p-0 mt-4 flex-col">
                                        <p className="font-semibold text-foreground">{testimonial.name}</p>
                                        <p className="text-sm text-muted-foreground">{testimonial.company}</p>
                                    </CardFooter>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Pricing Section */}
                <section id="pricing" className="py-20 lg:py-24 px-4">
                    <div className="max-w-7xl mx-auto">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                                Flexible Pricing for Every Stage of Growth
                            </h2>
                            <p className="mt-4 text-lg text-muted-foreground">
                                Choose the perfect plan for your business. All prices automatically convert to your local currency.
                            </p>
                        </div>
                        {isLoading ? (
                             <div className="flex justify-center items-center h-48">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 items-stretch">
                                {plans.map((plan) => (
                                    <Card key={plan.id} className={cn('flex flex-col rounded-2xl shadow-lg h-full', plan.isFeatured ? 'border-2 border-primary ring-4 ring-primary/20' : '')}>
                                        {plan.isFeatured && (
                                            <div className="py-2 px-4 bg-primary text-primary-foreground text-sm font-semibold rounded-t-xl text-center">Most Popular</div>
                                        )}
                                        <CardHeader className="p-6">
                                            <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                                            <p className="text-muted-foreground min-h-[3rem]">{plan.description}</p>
                                            <p className="text-4xl font-extrabold text-foreground mt-4">{getPriceForPlan(plan)}</p>
                                             <p className="text-sm text-muted-foreground">{plan.priceMonthlyUSD > 0 ? '/ month' : 'Forever'}</p>
                                             {plan.yearlyDiscountPercentage && plan.yearlyDiscountPercentage > 0 && (
                                                <Badge variant="secondary" className="mt-2 w-fit">Save {plan.yearlyDiscountPercentage}% yearly</Badge>
                                             )}
                                        </CardHeader>
                                        <CardContent className="p-6 pt-0 flex-grow">
                                            <ul className="space-y-3">
                                                <li className="flex items-center">
                                                    <Users className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                                                    <span className="text-sm text-muted-foreground">Up to <strong className="text-foreground">{plan.maxUsers}</strong> {plan.maxUsers === 1 ? 'user' : 'users'}</span>
                                                </li>
                                                <li className="flex items-center">
                                                    <Bot className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                                                    <span className="text-sm text-muted-foreground"><strong className="text-foreground">{plan.aiCreditsPerMonth.toLocaleString()}</strong> AI Credits</span>
                                                </li>
                                                {plan.maxImagesPerMonth !== undefined && (
                                                  <li className="flex items-center">
                                                      <Image className="h-5 w-5 text-green-500 mr-2 flex-shrink-0" />
                                                      <span className="text-sm text-muted-foreground"><strong className="text-foreground">{plan.maxImagesPerMonth.toLocaleString()}</strong> images/mo</span>
                                                  </li>
                                                )}
                                                {plan.featureIds.map((featureId, i) => (
                                                    <li key={i} className="flex items-start">
                                                        <Check className="h-5 w-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                                                        <span className="text-sm text-muted-foreground">{getFeatureName(featureId)}</span>
                                                    </li>
                                                ))}
                                                {plan.allowOverage && (
                                                  <li className="flex items-start pt-2 border-t">
                                                      <Zap className="h-4 w-4 text-yellow-500 mr-2 mt-0.5 flex-shrink-0" />
                                                      <span className="text-xs text-muted-foreground">Overage credits available</span>
                                                  </li>
                                                )}
                                            </ul>
                                        </CardContent>
                                        <CardFooter className="p-6 pt-0">
                                            <Button asChild className="w-full text-lg py-6" variant={plan.isFeatured ? 'accent' : 'outline'}><Link href="/signup">Get Started</Link></Button>
                                        </CardFooter>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
                
                {/* Final CTA Section */}
                <section className="py-20 lg:py-28 px-4 text-center bg-muted/30">
                    <div className="max-w-3xl mx-auto">
                        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                            Ready to Transform Your Business with OmniFlow?
                        </h2>
                        <p className="mt-6 text-lg text-muted-foreground">
                            Start your free trial today and experience the power of unified growth. No credit card required.
                        </p>
                        <div className="mt-8">
                             <Button size="lg" asChild variant="accent"><Link href="/signup">Sign Up for Free</Link></Button>
                        </div>
                    </div>
                </section>
            </main>

            {/* Footer Section */}
            <footer className="bg-background border-t">
                <div className="container mx-auto py-12 px-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
                        <div className="col-span-2 md:col-span-4 lg:col-span-1">
                             <Link href="#" className="flex items-center gap-2 font-bold text-xl text-primary">
                                <Bot className="h-7 w-7" />
                                <span>OmniFlow</span>
                            </Link>
                            <p className="text-sm text-muted-foreground mt-4">The all-in-one platform to automate your growth.</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-foreground">Features</h4>
                            <ul className="mt-4 space-y-2 text-sm">
                                <li><Link href="#features" className="text-muted-foreground hover:text-primary">CRM</Link></li>
                                <li><Link href="#features" className="text-muted-foreground hover:text-primary">AI Content</Link></li>
                                <li><Link href="#features" className="text-muted-foreground hover:text-primary">Marketing</Link></li>
                            </ul>
                        </div>
                         <div>
                            <h4 className="font-semibold text-foreground">Resources</h4>
                            <ul className="mt-4 space-y-2 text-sm">
                                <li><Link href="#" className="text-muted-foreground hover:text-primary">Blog</Link></li>
                                <li><Link href="#" className="text-muted-foreground hover:text-primary">Help Center</Link></li>
                                <li><Link href="#" className="text-muted-foreground hover:text-primary">API Docs</Link></li>
                            </ul>
                        </div>
                         <div>
                            <h4 className="font-semibold text-foreground">Company</h4>
                            <ul className="mt-4 space-y-2 text-sm">
                                <li><Link href="#" className="text-muted-foreground hover:text-primary">About Us</Link></li>
                                <li><Link href="#" className="text-muted-foreground hover:text-primary">Careers</Link></li>
                                <li><Link href="#" className="text-muted-foreground hover:text-primary">Contact</Link></li>
                            </ul>
                        </div>
                          <div className="col-span-2 md:col-span-1">
                            <h4 className="font-semibold text-foreground">Legal</h4>
                            <ul className="mt-4 space-y-2 text-sm">
                                <li><Link href="#" className="text-muted-foreground hover:text-primary">Privacy Policy</Link></li>
                                <li><Link href="#" className="text-muted-foreground hover:text-primary">Terms of Service</Link></li>
                            </ul>
                        </div>
                    </div>
                     <div className="mt-8 border-t pt-6 text-center text-sm text-muted-foreground">
                        <p>&copy; {new Date().getFullYear()} OmniFlow, Inc. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
