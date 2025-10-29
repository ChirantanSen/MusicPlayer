"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  IconButton,
  Paper,
  Typography,
  Grid,
  Slider,
  Stack,
  AppBar,
  Toolbar,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Drawer,
  TextField,
  ListItemButton,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import SkipPreviousIcon from "@mui/icons-material/SkipPrevious";
import LibraryMusicIcon from "@mui/icons-material/LibraryMusic";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import HomeIcon from "@mui/icons-material/Home";
import FavoriteIcon from "@mui/icons-material/Favorite";
import DeleteIcon from "@mui/icons-material/Delete";
import RestoreIcon from "@mui/icons-material/Restore";
import SettingsIcon from "@mui/icons-material/Settings";
import ClearAllIcon from "@mui/icons-material/ClearAll";
import HistoryIcon from "@mui/icons-material/History";

const drawerWidth = 240;

type Track = {
  id: string;
  name: string;
  url: string;
  favorite?: boolean;
};

type HistoryItem = {
  id: string;
  name: string;
  playedAt: string;
};

const isAudioFile = (file: File) =>
  file.type.startsWith("audio/") ||
  /\.(mp3|wav|ogg|m4a|flac)$/i.test(file.name);

export default function SpotifyStyleMusicPlayer() {
  const [isClient, setIsClient] = useState(false);
  const [themeMode, setThemeMode] = useState<"dark" | "light">("dark");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [deletedTracks, setDeletedTracks] = useState<Track[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeTab, setActiveTab] = useState<
    "home" | "favorites" | "deleted" | "recent" | "settings"
  >("home");
  const [editingId, setEditingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // ✅ Client setup
  useEffect(() => setIsClient(true), []);

  // ✅ Load from localStorage
  useEffect(() => {
    if (!isClient) return;
    const savedTheme = localStorage.getItem("themeMode");
    const savedTracks = localStorage.getItem("tracks");
    const savedDeleted = localStorage.getItem("deletedTracks");
    const savedHistory = localStorage.getItem("recentHistory");

    if (savedTheme === "light" || savedTheme === "dark") setThemeMode(savedTheme);
    if (savedTracks) setTracks(JSON.parse(savedTracks));
    if (savedDeleted) setDeletedTracks(JSON.parse(savedDeleted));
    if (savedHistory) setHistory(JSON.parse(savedHistory));
  }, [isClient]);

  // ✅ Save everything
  useEffect(() => {
    if (isClient) localStorage.setItem("themeMode", themeMode);
  }, [themeMode]);
  useEffect(() => {
    if (isClient) localStorage.setItem("tracks", JSON.stringify(tracks));
  }, [tracks]);
  useEffect(() => {
    if (isClient) localStorage.setItem("deletedTracks", JSON.stringify(deletedTracks));
  }, [deletedTracks]);
  useEffect(() => {
    if (isClient) localStorage.setItem("recentHistory", JSON.stringify(history));
  }, [history]);

  // ✅ Upload
  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const validTracks: Track[] = Array.from(files)
      .filter(isAudioFile)
      .map((file) => ({
        id: crypto.randomUUID(),
        name: file.name,
        url: URL.createObjectURL(file),
        favorite: false,
      }));
    setTracks((prev) => [...prev, ...validTracks]);
    if (currentIndex === null && validTracks.length > 0) setCurrentIndex(0);
  };

  // ✅ History
  const addToHistory = (track: Track) => {
    const newItem: HistoryItem = {
      id: track.id,
      name: track.name,
      playedAt: new Date().toLocaleString(),
    };
    setHistory((prev) => [newItem, ...prev.filter((h) => h.id !== track.id)].slice(0, 10));
  };

  // ✅ Controls
  const playIndex = (index: number) => {
    if (index < 0 || index >= tracks.length) return;
    setCurrentIndex(index);
    setPlaying(true);
    addToHistory(tracks[index]);
  };

  const playNext = () => {
    if (tracks.length === 0) return;
    setCurrentIndex((prev) => {
      const next = prev === null ? 0 : (prev + 1) % tracks.length;
      addToHistory(tracks[next]);
      return next;
    });
    setPlaying(true);
  };

  const playPrev = () => {
    if (tracks.length === 0) return;
    setCurrentIndex((prev) => {
      const prevIndex = prev === null ? 0 : (prev - 1 + tracks.length) % tracks.length;
      addToHistory(tracks[prevIndex]);
      return prevIndex;
    });
    setPlaying(true);
  };

  const toggleFavorite = (id: string) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, favorite: !t.favorite } : t))
    );
  };

  const deleteTrack = (id: string) => {
    const trackToDelete = tracks.find((t) => t.id === id);
    if (!trackToDelete) return;
    setDeletedTracks((prev) => {
      if (prev.some((t) => t.id === id)) return prev;
      return [...prev, trackToDelete];
    });
    setTracks((prev) => prev.filter((t) => t.id !== id));
    if (currentIndex !== null && tracks[currentIndex]?.id === id) {
      setPlaying(false);
      setCurrentIndex(null);
    }
  };

  const restoreTrack = (id: string) => {
    const trackToRestore = deletedTracks.find((t) => t.id === id);
    if (!trackToRestore) return;
    setTracks((prev) => {
      if (prev.some((t) => t.id === id)) return prev;
      return [trackToRestore, ...prev];
    });
    setDeletedTracks((prev) => prev.filter((t) => t.id !== id));
  };

  const clearDeleted = () => {
    setDeletedTracks([]);
    localStorage.removeItem("deletedTracks");
  };

  const saveName = (id: string, newName: string) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, name: newName } : t))
    );
    setEditingId(null);
  };

  // ✅ Audio handling
  useEffect(() => {
    if (!isClient) return;
    const audio = audioRef.current;
    if (!audio || currentIndex === null || !tracks[currentIndex]) return;

    audio.src = tracks[currentIndex].url;
    audio.load();

    const onLoaded = () => setDuration(audio.duration || 0);
    const onTime = () => setPosition(audio.currentTime || 0);
    const onEnd = () => playNext();

    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnd);

    if (playing) audio.play().catch(console.warn);
    else audio.pause();

    return () => {
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnd);
    };
  }, [currentIndex, playing, tracks]);

  const handleSeek = (_: any, value: number | number[]) => {
    const audio = audioRef.current;
    const newPos = Array.isArray(value) ? value[0] : value;
    if (audio) {
      audio.currentTime = newPos;
      setPosition(newPos);
    }
  };

  const displayedTracks =
    activeTab === "favorites"
      ? tracks.filter((t) => t.favorite)
      : activeTab === "deleted"
      ? deletedTracks
      : activeTab === "recent"
      ? history.map((h) => ({
          id: h.id,
          name: `${h.name} (played at ${h.playedAt})`,
          url: "",
        }))
      : tracks;

  if (!isClient) return null;

  return (
    <Box
      sx={{
        display: "flex",
        bgcolor: themeMode === "dark" ? "#121212" : "#f5f5f5",
        color: themeMode === "dark" ? "#fff" : "#000",
        height: "100vh",
        transition: "background-color 0.3s, color 0.3s",
      }}
    >
      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: {
            width: drawerWidth,
            boxSizing: "border-box",
            bgcolor: themeMode === "dark" ? "#000" : "#fff",
            color: themeMode === "dark" ? "#fff" : "#000",
            borderRight: themeMode === "dark" ? "1px solid #222" : "1px solid #ddd",
          },
        }}
      >
        <Toolbar>
          <Typography variant="h6" fontWeight={700}>
            Music Player
          </Typography>
        </Toolbar>
        <Divider sx={{ borderColor: themeMode === "dark" ? "#333" : "#ccc" }} />

        <List>
          {[
            { tab: "home", icon: <HomeIcon />, label: "Home" },
            { tab: "favorites", icon: <FavoriteIcon />, label: "Favorites" },
            { tab: "recent", icon: <HistoryIcon />, label: "Recently Played" },
            { tab: "deleted", icon: <DeleteIcon />, label: "Deleted Songs" },
            { tab: "settings", icon: <SettingsIcon />, label: "Settings" },
          ].map(({ tab, icon, label }) => (
            <ListItem disablePadding key={tab}>
              <ListItemButton
                selected={activeTab === tab}
                onClick={() => setActiveTab(tab as any)}
              >
                <ListItemIcon
                  sx={{
                    color:
                      activeTab === tab
                        ? "#1db954"
                        : themeMode === "dark"
                        ? "#fff"
                        : "#000",
                  }}
                >
                  {icon}
                </ListItemIcon>
                <ListItemText primary={label} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Drawer>

      {/* Main Content */}
      <Box sx={{ flexGrow: 1, p: 3, overflowY: "auto" }}>
        {activeTab === "settings" ? (
          <Box sx={{ p: 3 }}>
            <Typography variant="h5" gutterBottom>
              Settings ⚙️
            </Typography>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Typography>Theme:</Typography>
              <Button
                variant="contained"
                sx={{
                  bgcolor: themeMode === "dark" ? "#1db954" : "#333",
                  "&:hover": {
                    bgcolor: themeMode === "dark" ? "#18a948" : "#555",
                  },
                }}
                onClick={() =>
                  setThemeMode((prev) => (prev === "dark" ? "light" : "dark"))
                }
              >
                Switch to {themeMode === "dark" ? "Light" : "Dark"} Mode
              </Button>
            </Stack>
          </Box>
        ) : (
          <>
            <Typography variant="h4" fontWeight={700} mb={2}>
              {activeTab === "favorites"
                ? "Your Favorite Songs"
                : activeTab === "deleted"
                ? "Deleted Songs"
                : activeTab === "recent"
                ? "Recently Played"
                : "Your Music Library"}
            </Typography>

            {activeTab === "deleted" && deletedTracks.length > 0 && (
              <Button
                variant="outlined"
                color="error"
                startIcon={<ClearAllIcon />}
                onClick={clearDeleted}
              >
                Clear All
              </Button>
            )}

            {activeTab === "home" && (
              <Box
                sx={{
                  p: 4,
                  border: `2px dashed ${themeMode === "dark" ? "#333" : "#ccc"}`,
                  borderRadius: 2,
                  textAlign: "center",
                  bgcolor: themeMode === "dark" ? "#1a1a1a" : "#fafafa",
                  mb: 3,
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFiles(e.dataTransfer.files);
                }}
                onDragOver={(e) => e.preventDefault()}
              >
                <Typography variant="body1" mb={1}>
                  Drag & Drop audio files here or click to upload
                </Typography>
                <Button variant="contained" component="label" startIcon={<UploadFileIcon />}>
                  Upload
                  <input
                    type="file"
                    hidden
                    multiple
                    accept="audio/*"
                    onChange={(e) => handleFiles(e.target.files)}
                  />
                </Button>
              </Box>
            )}

            <Grid container spacing={2}>
              {displayedTracks.length === 0 ? (
                <Typography variant="body2" sx={{ ml: 2, mt: 2 }}>
                  No songs to display.
                </Typography>
              ) : (
                displayedTracks.map((t, i) => (
                  <Grid item xs={12} sm={6} md={4} key={t.id}>
                    <Paper
                      sx={{
                        bgcolor:
                          currentIndex === i
                            ? themeMode === "dark"
                              ? "#1db95433"
                              : "#d4f7d4"
                            : themeMode === "dark"
                            ? "#1a1a1a"
                            : "#fff",
                        p: 2,
                        borderRadius: 2,
                        cursor: "pointer",
                        transition: "0.3s",
                        "&:hover": {
                          bgcolor:
                            themeMode === "dark" ? "#222" : "#f0f0f0",
                        },
                        color: themeMode === "dark" ? "#fff" : "#000",
                        animation:
                          currentIndex === i && playing
                            ? "pulse 1.5s infinite ease-in-out"
                            : "none",
                        "@keyframes pulse": {
                          "0%": { boxShadow: "0 0 0px #1db954" },
                          "50%": { boxShadow: "0 0 15px #1db954" },
                          "100%": { boxShadow: "0 0 0px #1db954" },
                        },
                      }}
                    >
                      <Box display="flex" alignItems="center" gap={2}>
                        <Box
                          sx={{
                            width: 64,
                            height: 64,
                            bgcolor: themeMode === "dark" ? "#333" : "#ddd",
                            borderRadius: 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                          onClick={() => activeTab !== "deleted" && playIndex(i)}
                        >
                          <LibraryMusicIcon
                            sx={{
                              fontSize: 32,
                              color:
                                currentIndex === i ? "#1db954" : "inherit",
                            }}
                          />
                        </Box>

                        <Box sx={{ flex: 1 }}>
                          {editingId === t.id ? (
                            <TextField
                              size="small"
                              fullWidth
                              variant="outlined"
                              defaultValue={t.name}
                              onBlur={(e) => saveName(t.id, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter")
                                  saveName(
                                    t.id,
                                    (e.target as HTMLInputElement).value
                                  );
                              }}
                              autoFocus
                            />
                          ) : (
                            <Typography
                              variant="subtitle1"
                              noWrap
                              sx={{
                                color:
                                  currentIndex === i ? "#1db954" : "inherit",
                                fontWeight:
                                  currentIndex === i ? 600 : 400,
                              }}
                              onDoubleClick={() => setEditingId(t.id)}
                            >
                              {t.name}
                            </Typography>
                          )}

                          {activeTab !== "recent" && (
                            <IconButton
                              size="small"
                              sx={{
                                color:
                                  currentIndex === i
                                    ? "#1db954"
                                    : "gray",
                                "&:hover": { color: "#1db954" },
                              }}
                              onClick={() => {
                                if (currentIndex === i) {
                                  setPlaying((p) => !p);
                                } else {
                                  playIndex(i);
                                }
                              }}
                            >
                              {playing && currentIndex === i ? (
                                <PauseIcon />
                              ) : (
                                <PlayArrowIcon />
                              )}
                            </IconButton>
                          )}
                        </Box>

                        {activeTab === "deleted" ? (
                          <IconButton onClick={() => restoreTrack(t.id)}>
                            <RestoreIcon sx={{ color: "#1db954" }} />
                          </IconButton>
                        ) : activeTab === "recent" ? null : (
                          <>
                            <IconButton onClick={() => toggleFavorite(t.id)}>
                              <FavoriteIcon
                                sx={{ color: t.favorite ? "#e91e63" : "gray" }}
                              />
                            </IconButton>
                            <IconButton onClick={() => deleteTrack(t.id)}>
                              <DeleteIcon sx={{ color: "gray" }} />
                            </IconButton>
                          </>
                        )}
                      </Box>
                    </Paper>
                  </Grid>
                ))
              )}
            </Grid>
          </>
        )}
      </Box>

      {/* Bottom Player */}
      <AppBar
        position="fixed"
        sx={{
          top: "auto",
          bottom: 0,
          bgcolor: themeMode === "dark" ? "#181818" : "#eaeaea",
          borderTop: themeMode === "dark" ? "1px solid #333" : "1px solid #ccc",
        }}
      >
        <Toolbar
          sx={{
            justifyContent: "space-between",
            color: themeMode === "dark" ? "#fff" : "#000",
          }}
        >
          {/* Left: Song Info */}
          <Box display="flex" alignItems="center" gap={2}>
            <LibraryMusicIcon sx={{ color: "#1db954" }} />
            <Box>
              <Typography variant="subtitle2" sx={{ color: "inherit" }}>
                {currentIndex === null
                  ? "No song selected"
                  : tracks[currentIndex]?.name}
              </Typography>
              <Typography variant="caption" sx={{ color: "gray" }}>
                {Math.floor(position / 60)}:
                {String(Math.floor(position % 60)).padStart(2, "0")} /{" "}
                {Math.floor(duration / 60)}:
                {String(Math.floor(duration % 60)).padStart(2, "0")}
              </Typography>
            </Box>
          </Box>

          {/* Middle: Controls */}
          <Stack direction="row" spacing={2} alignItems="center">
            <IconButton
              color="inherit"
              onClick={playPrev}
              sx={{ "&:hover": { color: "#1db954" } }}
            >
              <SkipPreviousIcon />
            </IconButton>

            <IconButton
              color="inherit"
              onClick={() => setPlaying((p) => !p)}
              sx={{ "&:hover": { color: "#1db954" } }}
            >
              {playing ? <PauseIcon /> : <PlayArrowIcon />}
            </IconButton>

            <IconButton
              color="inherit"
              onClick={playNext}
              sx={{ "&:hover": { color: "#1db954" } }}
            >
              <SkipNextIcon />
            </IconButton>
          </Stack>

          {/* Right: Progress Bar */}
          <Box sx={{ flex: 1, mx: 4 }}>
            <Slider
              min={0}
              max={duration || 0}
              value={position}
              onChange={handleSeek}
              sx={{
                color: "#1db954",
                "& .MuiSlider-thumb": {
                  bgcolor: "#1db954",
                },
              }}
            />
          </Box>
          <audio ref={audioRef} />
        </Toolbar>
      </AppBar>
    </Box>
  );
}




