
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { getStoredSocialMediaPosts } from '@/lib/social-media-post-data';
import type { SocialMediaPost } from '@/types/social-media';
import { Card, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { format } from 'date-fns';
import { ArrowLeft, Loader2, AlertTriangle, Rss, FileCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import NextImage from 'next/image';
import { useAuth } from '@/hooks/use-auth';

interface BlogPostClientProps {
    postId: string;
}

export default function BlogPostClient({ postId }: BlogPostClientProps) {
  const [post, setPost] = useState<SocialMediaPost | null | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const { appUser } = useAuth(); // Get user to access companyId

  useEffect(() => {
    // We define an async function inside useEffect to handle data fetching
    const loadPost = async () => {
      if (!appUser?.companyId || !postId) {
        setIsLoading(false);
        return;
      }
      
      try {
        const allPosts = await getStoredSocialMediaPosts(appUser.companyId);
        // Allow finding either BlogPost or SalesLandingPage
        const foundPost = allPosts.find(p => p.id === postId && (p.platform === 'BlogPost' || p.platform === 'SalesLandingPage'));
        setPost(foundPost || null);
      } catch (error) {
        console.error("Failed to load post:", error);
        setPost(null);
      } finally {
        setIsLoading(false);
      }
    };
    
    // We only call the async function when we have the necessary user context
    if (appUser) {
        loadPost();
    } else {
        // If there's no user yet (e.g., still loading context), we wait.
        // We set loading to true to show a spinner until user context is resolved.
        setIsLoading(true);
    }
  }, [postId, appUser]);

  const isWebPage = post?.platform === 'SalesLandingPage' || post?.platform === 'BlogPost';
  const contentToRender = isWebPage ? post?.textContent : '';

  // This useEffect now runs unconditionally, satisfying the Rules of Hooks.
  // The logic inside it will only execute when the conditions are met.
  useEffect(() => {
    if (isWebPage && contentToRender) {
      document.open();
      document.write(contentToRender);
      document.close();
    }
  }, [isWebPage, contentToRender]);


  if (isLoading || (appUser && post === undefined)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  // If it's a sales page or blog post, we render nothing in React as the document is being replaced by the useEffect hook.
  // Returning null here prevents React from trying to render anything further for this component tree.
  if (isWebPage) {
    return null;
  }

  // This part of the component will effectively not be reached if it's a BlogPost or SalesLandingPage
  if (!post) {
    return (
       <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
            <Card className="w-full max-w-2xl text-center">
                <CardHeader>
                    <CardTitle className="flex items-center justify-center gap-2">
                        <AlertTriangle className="h-6 w-6 text-destructive" />
                        Content Not Found
                    </CardTitle>
                    <CardDescription>
                        The content page you are looking for could not be found or is not a valid blog post/sales page.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">It might have been deleted or the link is incorrect.</p>
                </CardContent>
                 <CardFooter className="justify-center">
                    <Button asChild>
                        <Link href="/">
                            <ArrowLeft className="mr-2 h-4 w-4" /> Go to Dashboard
                        </Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
  }

  // Fallback rendering (should not be reached for new blog/sales page implementation)
  return (
    <div className="bg-background text-foreground min-h-screen">
      <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8">
        <article className="prose prose-lg dark:prose-invert max-w-none">
          <header className="mb-8">
            <h1 className="text-4xl font-extrabold tracking-tight leading-tight md:text-5xl">
              {post.originalTopic || 'Content Page'}
            </h1>
             <p className="text-sm text-muted-foreground mt-2">Published on {post.createdAt?.toDate ? format(post.createdAt.toDate(), 'MMMM d, yyyy') : 'Date not available'}</p>
          </header>
          
          <pre>{contentToRender}</pre>

        </article>
          <footer className="mt-12 pt-6 border-t">
              <Button asChild variant="outline">
                <Link href="/social-media/content-hub">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Content Hub
                </Link>
              </Button>
          </footer>
      </div>
    </div>
  );
}
