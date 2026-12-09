import * as THREE from 'three';
import Application from '../Application';
import Resources from '../Utils/Resources';
import Laptop from './Laptop';
import MonitorScreen from './MonitorScreen';
import Lighting from './Lighting';
import Stage from './Stage';
import DeskProps from './DeskProps';
import DeskAndChair from './DeskAndChair';
import Speakers from './Speakers';
import LegoPorsche from './LegoPorsche';
import AudioManager from '../Audio/AudioManager';
import ContactShadows from './ContactShadows';
import DustMotes from './DustMotes';
import SceneHotspots from './SceneHotspots';
import CoffeeMug from './CoffeeMug';
import Cables from './Cables';
import SceneSecrets from './SceneSecrets';
import FallingLeaves from './FallingLeaves';
import MoonLamp from './MoonLamp';
import NotepadPages from './NotepadPages';
import Seasons from './Seasons';
import Inspector from './Inspector';
import CameraGallery from './CameraGallery';
import DrawerCubes from './DrawerCubes';
import PlantSway from './PlantSway';
import PosterNiche from './PosterNiche';
import Weather from './Weather';
import Curtain from './Curtain';
import { createFloorPlants } from './FloorPlants';

export default class World {
    application: Application;
    scene: THREE.Scene;
    resources: Resources;

    // Objects in the scene
    lighting: Lighting;
    stage: Stage;
    props: DeskProps;
    deskAndChair: DeskAndChair;
    speakers: Speakers;
    porsche: LegoPorsche;
    laptop: Laptop;
    monitorScreen: MonitorScreen;
    audioManager: AudioManager;
    contactShadows: ContactShadows;
    dust: DustMotes;
    hotspots: SceneHotspots;
    mug: CoffeeMug;
    cables: Cables;
    secrets: SceneSecrets;
    leaves: FallingLeaves;
    lamp: MoonLamp;
    notepad: NotepadPages;
    seasons: Seasons;
    inspector: Inspector;
    gallery: CameraGallery;
    cubes: DrawerCubes;
    plants: PlantSway;
    niche: PosterNiche;
    weather: Weather;
    curtain: Curtain;

    constructor() {
        this.application = new Application();
        this.scene = this.application.scene;
        this.resources = this.application.resources;
        // Wait for resources
        this.resources.on('ready', () => {
            this.lighting = new Lighting();
            this.curtain = new Curtain(this.lighting.window);
            this.stage = new Stage();
            this.deskAndChair = new DeskAndChair();
            this.speakers = new Speakers();
            this.props = new DeskProps();
            this.porsche = new LegoPorsche();
            this.laptop = new Laptop();
            this.mug = new CoffeeMug();
            const { lunarColor, lunarNormal } = this.resources.items.texture;
            this.lamp = new MoonLamp(lunarColor, lunarNormal);
            this.cables = new Cables();
            this.scene.add(this.lamp.group);
            const plantModel = this.resources.items.gltfModel.floorPlantsModel;
            if (plantModel) {
                const plants = createFloorPlants(plantModel.scene);
                plants.name = 'FloorPlants';
                this.scene.add(plants);
                this.plants = new PlantSway(plants);
            }
            this.monitorScreen = new MonitorScreen(this.laptop.screenFrame, this.lighting);
            this.lighting.addScreenLight(this.laptop.screenFrame);
            // After every object is placed: footprints are measured from them
            this.contactShadows = new ContactShadows();
            this.lighting.applyEnvironmentIntensity();
            this.dust = new DustMotes(this.lighting);
            const drawer = this.deskAndChair.drawer;
            this.hotspots = new SceneHotspots(this.laptop.screenFrame, drawer.front, drawer.lowerHandle);
            this.audioManager = new AudioManager();
            this.leaves = new FallingLeaves();
            this.notepad = new NotepadPages();
            this.seasons = new Seasons();
            this.inspector = new Inspector();
            this.gallery = new CameraGallery();
            this.cubes = new DrawerCubes();
            this.secrets = new SceneSecrets();
            // After the secrets: it adds its roll to the poster materials they set up
            this.niche = new PosterNiche();
            this.weather = new Weather();
        });
    }

    update() {
        if (this.deskAndChair) { this.deskAndChair.drawer.update(); this.deskAndChair.swivel(); }
        // Weather first: the lighting reads it
        if (this.weather) this.weather.update();
        if (this.lighting) this.lighting.update();
        if (this.curtain) this.curtain.update();
        if (this.monitorScreen) this.monitorScreen.update();
        if (this.dust) this.dust.update();
        if (this.mug) this.mug.update();
        if (this.lamp) this.lamp.update(this.application.time.delta);
        if (this.hotspots) this.hotspots.update();
        if (this.secrets) this.secrets.update();
        if (this.leaves) this.leaves.update();
        if (this.notepad) this.notepad.update();
        if (this.cables) this.cables.update();
        if (this.seasons) this.seasons.update();
        if (this.inspector) this.inspector.update();
        if (this.cubes) this.cubes.update();
        if (this.gallery) this.gallery.update();
        if (this.plants) this.plants.update();
        if (this.niche) this.niche.update();
        if (this.porsche) this.porsche.update();
    }
}
